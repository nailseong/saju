# 한컵사주

생일 넣고, 물 붓고, 끝. 3초 만에 보는 사주와 신년운세. 서버 없이 브라우저에서만 계산한다.

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

`main`에 올리면 테스트를 거쳐 https://nailseong.github.io/saju/ 로 자동 배포된다.
다른 주소에 올릴 때는 `vite.config.ts`의 `base`를 바꾼다.

- `src/engine` 만세력·운세 점수·비교 집단 (UI와 무관한 순수 함수)
- `src/content.ts` 풀이 문구 전부
- `src/ui` 화면과 컵 캐릭터(SVG)
- `src/data/terms.json` 1919~2051년 절기 시각. `npm run gen:terms`로 다시 만든다

## 계산 기준

- 해는 입춘, 달은 절기에 바뀐다. 표준시 변경과 서머타임은 `Asia/Seoul` 이력으로 보정한다.
- 시주는 동경 127.5도 기준(자시 23:30~01:30), 날은 23:30에 바뀐다. 야자시를 따로 두지 않는다.
- 대운은 쓰지 않아서 성별을 묻지 않는다.
- 11월부터는 다음 해 운세를 보여준다.
- 점수는 전통 이론(십성, 신강·신약, 합·충)을 바탕으로 직접 정한 가중치다. `src/engine/fortune.ts`

## 비교 기능

실제 이용자 통계가 아니다. 같은 년생·띠·생시·일간에 해당하는 생년월일시 조합을 전부 계산한 분포다.
