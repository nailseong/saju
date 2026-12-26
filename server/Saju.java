import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.*;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.stream.Stream;
import java.util.zip.GZIPOutputStream;

/**
 * 한컵사주 서버. 의존성 없이 JDK 17 이상에서 바로 실행한다: java Saju.java
 * 앱이 보낸 익명 이용 기록을 하루에 파일 하나(events/2026-12-26.ndjson)로 쌓고, 비밀번호로 들어온 어드민에게 돌려준다.
 * 단톡방 라면의 방(rooms/<id>.json)에는 별명과 궁합 코드만 두고, 30일 동안 새로 들어오는 사람이 없으면 지운다.
 * 계산은 어드민 화면(src/admin/metrics.ts)이 한다. IP와 생일은 저장하지 않는다.
 *
 * 환경 변수: PORT(8790) DATA(data) ORIGIN(https://nailseong.github.io)
 */
public class Saju {
    static final int PORT = Integer.parseInt(env("PORT", "8790"));
    static final Path DATA = Path.of(env("DATA", "data")).toAbsolutePath().normalize(), EVENTS = DATA.resolve("events"), ROOMS = DATA.resolve("rooms");
    static final Set<String> ORIGINS = Set.of(env("ORIGIN", "https://nailseong.github.io").split(","));
    static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    static final long DAY_LIMIT = 30L << 20;   // 하루 파일이 이보다 커지면 장난으로 보고 그만 받는다

    static String env(String k, String d) { String v = System.getenv(k); return v == null || v.isBlank() ? d : v; }

    public static void main(String[] a) throws Exception {
        if (a.length > 0 && a[0].equals("password")) { setPassword(); return; }
        Files.createDirectories(EVENTS); Files.createDirectories(ROOMS);
        Executors.newSingleThreadScheduledExecutor(r -> { Thread t = new Thread(r); t.setDaemon(true); return t; }).scheduleWithFixedDelay(Saju::sweepRooms, 0, 6, TimeUnit.HOURS);
        loadTokens();
        // 이 맥 안에서만 열린다. 밖에서는 Tailscale Funnel의 /saju 로만 들어온다
        HttpServer s = HttpServer.create(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), PORT), 0);
        s.setExecutor(Executors.newFixedThreadPool(8));
        s.createContext("/saju/health", x -> handle(x, "GET", y -> send(y, 200, Map.of("app", "hancup-saju"))));
        s.createContext("/saju/log", x -> handle(x, "POST", Saju::log));
        s.createContext("/saju/room", x -> handle(x, "POST", Saju::room));
        s.createContext("/saju/login", x -> handle(x, "POST", Saju::login));
        s.createContext("/saju/logout", x -> handle(x, "POST", Saju::logout));
        s.createContext("/saju/events", x -> handle(x, "GET", Saju::events));
        s.start();
        System.out.println("한컵사주 로그 서버: http://localhost:" + PORT + "/saju/health");
    }

    interface Work { void run(HttpExchange x) throws Exception; }

    static void handle(HttpExchange x, String method, Work w) throws IOException {
        try {
            if (cors(x)) return;
            if (!x.getRequestMethod().equals(method)) { send(x, 405, Map.of("error", "method")); return; }
            w.run(x);
        } catch (IllegalArgumentException | ClassCastException | NullPointerException e) {
            quiet(x, 400, "잘못된 요청입니다");
        } catch (Exception e) {
            System.err.println(x.getRequestURI().getPath() + " " + e);
            quiet(x, 500, "서버 오류");
        } finally { x.close(); }
    }

    /* ---------- 기록 받기 ---------- */

    /** 주소마다 1분에 120번. 주소는 메모리에서 세기만 하고 저장하지 않는다 */
    static final Map<String, Integer> hits = new ConcurrentHashMap<>();
    static volatile long minute = 0;
    static boolean tooMany(HttpExchange x) {
        long now = System.currentTimeMillis() / 60_000;
        if (now != minute) { minute = now; hits.clear(); }
        String ip = x.getRequestHeaders().getFirst("X-Forwarded-For");
        return hits.merge(ip == null ? "local" : ip, 1, Integer::sum) > 120;
    }

    /** {u: 방문자, s: 방문, e: [{i, t, e, p}]} */
    static void log(HttpExchange x) throws Exception {
        if (!ORIGINS.contains(String.valueOf(x.getRequestHeaders().getFirst("Origin")))) { send(x, 403, Map.of("error", "origin")); return; }
        if (tooMany(x)) { send(x, 429, Map.of("error", "slow down")); return; }
        Map<?, ?> q = body(x);
        String u = id(q.get("u"));
        List<?> list = (List<?>) q.get("e");
        if (list.size() > 200) throw new IllegalArgumentException();
        long now = System.currentTimeMillis();
        StringBuilder out = new StringBuilder();
        for (Object o : list) {
            Map<?, ?> e = (Map<?, ?>) o;
            String name = (String) e.get("e");
            if (!name.matches("[a-z_]{1,24}")) throw new IllegalArgumentException();
            long t = ((Double) e.get("t")).longValue();
            if (Math.abs(now - t) > 7 * 86_400_000L) t = now;   // 시계가 크게 틀린 기기
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("t", t); row.put("u", u); row.put("s", id(e.get("s"))); row.put("i", id(e.get("i"))); row.put("e", name); row.put("p", props((Map<?, ?>) e.get("p")));
            out.append(Json.write(row)).append('\n');
        }
        append(out.toString());
        x.sendResponseHeaders(204, -1);
    }

    /* ---------- 단톡방 라면 ---------- */

    static final int ROOM_SIZE = 12, ROOM_LIMIT = 20_000;
    static final long ROOM_LIFE = 30 * 86_400_000L;   // 새로 들어오거나 바뀐 지 30일이 지난 방은 지운다

    /**
     * {do: make|see|join|leave, id 방, k 내 열쇠, n 별명, c 궁합 코드} → {id, members: [{n, c}], me: 내 자리(-1이면 없음), k}
     * 방에는 별명과 궁합 코드(일주, 띠, 오행 개수)만 둔다. 열쇠는 본인에게만 준다.
     */
    static synchronized void room(HttpExchange x) throws Exception {
        if (!ORIGINS.contains(String.valueOf(x.getRequestHeaders().getFirst("Origin")))) { send(x, 403, Map.of("error", "origin")); return; }
        if (tooMany(x)) { send(x, 429, Map.of("error", "slow down")); return; }
        Map<?, ?> q = body(x);
        String what = (String) q.get("do"), key = q.get("k") == null ? "" : id(q.get("k"));
        boolean make = what.equals("make");
        String id = make ? word(10) : id(q.get("id"));
        Path f = ROOMS.resolve(id + ".json");
        List<Object> members = new ArrayList<>();
        if (make) {
            try (Stream<Path> all = Files.list(ROOMS)) { if (all.count() >= ROOM_LIMIT) { send(x, 503, Map.of("error", "full")); return; } }
        } else {
            if (!Files.exists(f) || expired(f)) { send(x, 404, Map.of("error", "gone")); return; }
            members.addAll((List<?>) Json.read(Files.readString(f)));
        }
        int me = -1;
        for (int i = 0; i < members.size(); i++) if (!key.isEmpty() && key.equals(((Map<?, ?>) members.get(i)).get("k"))) me = i;
        switch (what) {
            case "see" -> { }
            case "make", "join" -> {
                if (me < 0 && members.size() >= ROOM_SIZE) { send(x, 409, Map.of("error", "full")); return; }
                if (me < 0) key = word(16);
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("k", key); m.put("n", nick((String) q.get("n"))); m.put("c", code((String) q.get("c")));
                if (me < 0) { me = members.size(); members.add(m); } else members.set(me, m);
                saveRoom(f, members);
            }
            case "leave" -> {
                if (me >= 0) { members.remove(me); me = -1; if (members.isEmpty()) Files.delete(f); else saveRoom(f, members); }
            }
            default -> throw new IllegalArgumentException();
        }
        List<Object> shown = new ArrayList<>();
        for (Object o : members) { Map<?, ?> m = (Map<?, ?>) o; shown.add(Map.of("n", m.get("n"), "c", m.get("c"))); }
        x.getResponseHeaders().set("Cache-Control", "no-store");
        send(x, 200, Map.of("id", id, "members", shown, "me", me, "k", me < 0 ? "" : key));
    }

    static void saveRoom(Path f, List<Object> members) throws IOException {
        Path t = f.resolveSibling(f.getFileName() + ".tmp");
        Files.writeString(t, Json.write(members));
        Files.move(t, f, java.nio.file.StandardCopyOption.REPLACE_EXISTING, java.nio.file.StandardCopyOption.ATOMIC_MOVE);
    }
    static boolean expired(Path f) throws IOException { return System.currentTimeMillis() - Files.getLastModifiedTime(f).toMillis() > ROOM_LIFE; }
    static synchronized void sweepRooms() {
        try (Stream<Path> all = Files.list(ROOMS)) { for (Path f : all.toList()) if (expired(f)) Files.delete(f); }
        catch (Exception e) { System.err.println("방 정리 " + e); }
    }
    static String word(int n) { String abc = "abcdefghijklmnopqrstuvwxyz0123456789"; var r = new java.security.SecureRandom(); StringBuilder b = new StringBuilder(); while (b.length() < n) b.append(abc.charAt(r.nextInt(36))); return b.toString(); }
    static String nick(String s) {
        s = s.replaceAll("[\\p{Cntrl}\\p{Cf}]", "").trim();
        if (s.isEmpty() || s.codePointCount(0, s.length()) > 8) throw new IllegalArgumentException();
        return s;
    }
    static String code(String s) { if (!s.matches("[0-5]\\d[0-9ab][0-8]{5}")) throw new IllegalArgumentException(); return s; }

    static String id(Object o) { String s = (String) o; if (!s.matches("[a-z0-9]{6,24}")) throw new IllegalArgumentException(); return s; }

    static Map<String, Object> props(Map<?, ?> p) {
        Map<String, Object> m = new LinkedHashMap<>();
        if (p.size() > 12) throw new IllegalArgumentException();
        p.forEach((k, v) -> {
            if (!((String) k).matches("[a-z]{1,16}")) throw new IllegalArgumentException();
            if (v instanceof String s) m.put((String) k, s.length() > 80 ? s.substring(0, 80) : s);
            else if (v instanceof Double d && Double.isFinite(d)) m.put((String) k, d == Math.rint(d) && Math.abs(d) < 1e15 ? (Object) d.longValue() : d);
            else if (v instanceof Boolean) m.put((String) k, v);
        });
        return m;
    }

    static synchronized void append(String lines) throws IOException {
        Path f = EVENTS.resolve(LocalDate.now(SEOUL) + ".ndjson");
        if (Files.exists(f) && Files.size(f) > DAY_LIMIT) throw new IOException("하루 용량을 넘었습니다");
        Files.writeString(f, lines, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
    }

    /** 지금까지의 기록을 한 줄에 하나씩 */
    static void events(HttpExchange x) throws Exception {
        String t = bearer(x);
        if (t == null || !tokens.contains(sha(t))) { send(x, 401, Map.of("error", "login")); return; }
        List<Path> files;
        try (Stream<Path> s = Files.list(EVENTS)) { files = s.filter(f -> f.toString().endsWith(".ndjson")).sorted().toList(); }
        x.getResponseHeaders().set("Content-Type", "application/x-ndjson; charset=utf-8");
        x.getResponseHeaders().set("Cache-Control", "no-store");
        x.getResponseHeaders().set("Content-Encoding", "gzip");
        x.sendResponseHeaders(200, 0);
        try (OutputStream o = new GZIPOutputStream(x.getResponseBody())) { for (Path f : files) Files.copy(f, o); }
    }

    /* ---------- 어드민 로그인 ----------
       data/password.txt  비밀번호를 되돌릴 수 없게 바꾼 값
       data/tokens.txt    로그인한 기기. 비밀번호를 바꾸면 모두 풀린다 */
    static final Set<String> tokens = ConcurrentHashMap.newKeySet();   // sha256(토큰)

    static byte[] hash(String pw, byte[] salt) throws Exception {
        String n = java.text.Normalizer.normalize(pw.trim(), java.text.Normalizer.Form.NFC);
        return javax.crypto.SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(new javax.crypto.spec.PBEKeySpec(n.toCharArray(), salt, 210_000, 256)).getEncoded();
    }
    static String hex(byte[] b) { return HexFormat.of().formatHex(b); }
    static String sha(String s) throws Exception { return hex(java.security.MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8))); }
    static byte[] random(int n) { byte[] b = new byte[n]; new java.security.SecureRandom().nextBytes(b); return b; }

    static void secret(Path f, String text) throws IOException {
        Files.createDirectories(f.getParent());
        if (!Files.exists(f)) Files.createFile(f);
        Files.setPosixFilePermissions(f, java.nio.file.attribute.PosixFilePermissions.fromString("rw-------"));
        Files.writeString(f, text);
    }

    static void setPassword() throws Exception {
        Console c = System.console();
        if (c == null) { System.err.println("터미널에서 직접 실행해 주세요."); System.exit(1); }
        while (true) {
            String a = new String(c.readPassword("어드민 비밀번호 (6자 이상, 화면에 보이지 않습니다): "));
            if (a.trim().length() < 6) { System.out.println("6자 이상으로 정해 주세요."); continue; }
            if (!a.equals(new String(c.readPassword("한 번 더: ")))) { System.out.println("서로 다릅니다. 다시 입력해 주세요."); continue; }
            byte[] salt = random(16);
            secret(DATA.resolve("password.txt"), hex(salt) + ":" + hex(hash(a, salt)));
            secret(DATA.resolve("tokens.txt"), "");
            System.out.println("저장했습니다."); return;
        }
    }

    static void saveTokens() throws IOException { secret(DATA.resolve("tokens.txt"), String.join("\n", tokens)); }
    static void loadTokens() throws IOException {
        Path f = DATA.resolve("tokens.txt");
        if (Files.exists(f)) for (String l : Files.readAllLines(f)) if (!l.isBlank()) tokens.add(l.trim());
    }

    static String bearer(HttpExchange x) { String a = x.getRequestHeaders().getFirst("Authorization"); return a != null && a.startsWith("Bearer ") ? a.substring(7) : null; }

    /** 5번 틀리면 로그인을 닫고, 더 틀릴 때마다 닫는 시간을 두 배로 늘린다(1분 → 최대 하루) */
    static int wrong = 0; static long closedUntil = 0;

    static synchronized void login(HttpExchange x) throws Exception {   // 한 번에 하나씩. 동시에 찔러서 잠금을 피하지 못하게
        String pw = (String) body(x).get("password");
        Path f = DATA.resolve("password.txt");
        if (!Files.exists(f)) { send(x, 503, Map.of("error", "아직 비밀번호가 없어요. 맥미니에서 server/install-mac.sh password 를 실행해 주세요.")); return; }
        long wait = closedUntil - System.currentTimeMillis();
        if (wait > 0) { send(x, 429, Map.of("error", "여러 번 틀려서 닫았어요. " + (wait / 60_000 + 1) + "분 뒤에 다시 해 주세요.")); return; }
        String[] p = Files.readString(f).trim().split(":");
        if (pw.length() > 200 || !java.security.MessageDigest.isEqual(hash(pw, HexFormat.of().parseHex(p[0])), HexFormat.of().parseHex(p[1]))) {
            if (++wrong >= 5) closedUntil = System.currentTimeMillis() + Math.min(86_400_000L, 60_000L << Math.min(11, wrong - 5));
            send(x, 401, Map.of("error", "비밀번호가 맞지 않아요.")); return;
        }
        wrong = 0;
        String t = hex(random(32)); tokens.add(sha(t)); saveTokens();
        send(x, 200, Map.of("token", t));
    }

    static synchronized void logout(HttpExchange x) throws Exception { String t = bearer(x); if (t != null && tokens.remove(sha(t))) saveTokens(); send(x, 200, Map.of("ok", true)); }

    /** 한컵사주 화면(GitHub Pages)에서 온 요청만 브라우저가 읽을 수 있게 한다 */
    static boolean cors(HttpExchange x) throws IOException {
        String o = x.getRequestHeaders().getFirst("Origin");
        if (o != null && ORIGINS.contains(o)) {
            var h = x.getResponseHeaders();
            h.set("Access-Control-Allow-Origin", o); h.set("Vary", "Origin"); h.set("Access-Control-Allow-Headers", "Authorization, Content-Type"); h.set("Access-Control-Allow-Methods", "GET, POST"); h.set("Access-Control-Max-Age", "86400");
        }
        if (!x.getRequestMethod().equals("OPTIONS")) return false;
        x.sendResponseHeaders(204, -1); return true;
    }

    static void quiet(HttpExchange x, int code, String msg) { try { if (x.getResponseCode() < 0) send(x, code, Map.of("error", msg)); } catch (IOException ignored) { } }

    static void send(HttpExchange x, int code, Object body) throws IOException {
        byte[] b = Json.write(body).getBytes(StandardCharsets.UTF_8);
        x.getResponseHeaders().set("Content-Type", "application/json");
        x.sendResponseHeaders(code, b.length);
        x.getResponseBody().write(b);
    }

    static Map<?, ?> body(HttpExchange x) throws IOException {
        byte[] b = x.getRequestBody().readNBytes(64 * 1024 + 1);
        if (b.length > 64 * 1024) throw new IllegalArgumentException("too large");
        return (Map<?, ?>) Json.read(new String(b, StandardCharsets.UTF_8));
    }

    /* ---------- 작은 JSON 읽기/쓰기 ---------- */
    static class Json {
        final String s; int i;
        Json(String s) { this.s = s; }

        static Object read(String s) { Json j = new Json(s); Object v = j.value(0); j.ws(); if (j.i != s.length()) throw new IllegalArgumentException("json"); return v; }

        void ws() { while (i < s.length() && s.charAt(i) <= ' ') i++; }
        char next() { if (i >= s.length()) throw new IllegalArgumentException("json"); return s.charAt(i++); }
        boolean eat(char c) { ws(); if (i < s.length() && s.charAt(i) == c) { i++; return true; } return false; }
        void need(char c) { if (!eat(c)) throw new IllegalArgumentException("json " + i); }

        Object value(int d) {
            if (d > 32) throw new IllegalArgumentException("deep");
            if (eat('{')) { Map<String, Object> m = new LinkedHashMap<>(); if (eat('}')) return m; do { need('"'); String k = str(); need(':'); m.put(k, value(d + 1)); } while (eat(',')); need('}'); return m; }
            if (eat('[')) { List<Object> l = new ArrayList<>(); if (eat(']')) return l; do l.add(value(d + 1)); while (eat(',')); need(']'); return l; }
            if (eat('"')) return str();
            int a = i; while (i < s.length() && ",]} \n\r\t".indexOf(s.charAt(i)) < 0) i++;
            String w = s.substring(a, i);
            return switch (w) { case "true" -> true; case "false" -> false; case "null" -> null; default -> Double.valueOf(w); };
        }

        String str() {
            StringBuilder b = new StringBuilder();
            for (char c; (c = next()) != '"'; ) {
                if (c != '\\') { b.append(c); continue; }
                c = next();
                switch (c) { case 'n' -> b.append('\n'); case 't' -> b.append('\t'); case 'r' -> b.append('\r'); case 'b' -> b.append('\b'); case 'f' -> b.append('\f');
                    case 'u' -> { if (i + 4 > s.length()) throw new IllegalArgumentException("json"); b.append((char) Integer.parseInt(s.substring(i, i += 4), 16)); }
                    default -> b.append(c); }
            }
            return b.toString();
        }

        static String write(Object o) {
            if (o instanceof Map<?, ?> m) { StringJoiner j = new StringJoiner(",", "{", "}"); m.forEach((k, v) -> j.add(write(k.toString()) + ":" + write(v))); return j.toString(); }
            if (o instanceof Collection<?> c) { StringJoiner j = new StringJoiner(",", "[", "]"); c.forEach(v -> j.add(write(v))); return j.toString(); }
            if (o == null || o instanceof Number || o instanceof Boolean) return String.valueOf(o);
            StringBuilder b = new StringBuilder("\"");
            for (char c : o.toString().toCharArray()) { if (c == '"' || c == '\\') b.append('\\').append(c); else if (c < 32) b.append(String.format("\\u%04x", (int) c)); else b.append(c); }
            return b.append('"').toString();
        }
    }
}
