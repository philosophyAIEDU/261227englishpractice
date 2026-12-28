# 콘텐츠 추가하기

`content/` 폴더의 JSON 파일을 고치면 됩니다. 프로그래밍은 필요 없습니다.

## 먼저 알아 둘 규칙

- 글자는 큰따옴표 `"`로 감쌉니다. 문장 안에 큰따옴표가 필요하면 `\"`로 씁니다.
- 항목 사이에는 쉼표를 넣고, **마지막 항목 뒤에는 넣지 않습니다.**
- `id`는 파일 안에서 겹치면 안 됩니다. 영어 소문자, 숫자, `-`로 짓습니다.
- `level`은 `beginner`(초급), `intermediate`(중급), `advanced`(고급) 중 하나입니다.

형식이 틀리면 배포가 멈추고 `shadowing.json → 12 → level`처럼 위치를 알려 줍니다. 숫자는 0부터 셉니다. 12는 열세 번째 항목입니다.

## 쉐도잉 문장: `shadowing.json`

```json
{ "id": "b21", "level": "beginner", "en": "See you tomorrow.", "ko": "내일 봐요." }
```

직접 쓴 짧은 생활 문장을 넣으세요. 책, 노래, 영화 대사는 저작권이 있어 넣지 않습니다.

## 역할극 상황: `situations.json`

기존 항목 하나를 통째로 복사해 고치는 것이 쉽습니다. `situation`, `aiRole`, `learnerRole`은 AI가 읽으므로 영어로, `goalKo`는 학습자가 읽으므로 한국어로 씁니다. 초·중·고급을 모두 채워야 합니다. `icon`은 이미 다른 상황에서 쓰고 있는 이름 중에서 고르세요.

## 30초 과제: `challenges.json`

힌트는 세 단계입니다. `keywords`(핵심 단어), `starter`(문장 시작), `example`(예시 문장). 학습자가 눌러야만 보입니다.

## 시리즈: `series.json`

영상을 올리면 해당 편의 `youtubeUrl`에 주소를 넣으세요. 비어 있으면 "영상 준비 중"으로 보입니다.

```json
"youtubeUrl": "https://www.youtube.com/watch?v=..."
```

## 요금 예시: `pricing-example.json`

지금은 비어 있습니다. 공식 페이지에서 직접 확인한 값만 넣고 `checkedAt`에 확인한 날짜를 적으세요. 날짜 없이 가격을 넣으면 배포가 멈춥니다. 금액은 화면에 보일 글자 그대로 씁니다.

```json
{
  "checkedAt": "2027-01-05",
  "items": [{ "name": "서비스 이름", "price": "$0.00", "unit": "1분", "url": "https://공식-요금-페이지" }]
}
```

파일에 이미 있는 다른 항목은 지우지 마세요.

## 설치 화면 사진

사진을 `public/setup/`에 넣고, `src/i18n/ko.ts`에서 해당 설치 단계의 `trouble:` 아래에 한 줄을 더합니다.

```ts
shot: { src: '/setup/start.webp', alt: '압축을 푼 폴더에서 start 파일이 있는 곳' },
```

## 공부법과 FAQ: `study-tips.json`, `faq.json`

연구 결과나 숫자를 쓸 때는 출처를 확인하세요. 아직 확인하지 못했다면 `TODO(출처)`로 남기고, 화면에 내보내지 않습니다.
