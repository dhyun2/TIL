---
source: dde1dcbd694d0a2b1923263aa5f643e5e3c9c780
merge: 4addc2eb174669b6c3056299f1b861dbbc978b8f
categories:
  - web
tags:
  - CORS
  - 동일 오리진 정책
  - 프리플라이트
review_thread:
  - role: user
    text: "내용\r

      - GET이여도 허용되지않은 헤더가 있으면 프리플라이트 요청한다.\r

      프리플라이트에서 막히면 -> 서버까지 닿지 않음\r

      단순 post -> 서버에서도 작업 ok, 하지만 그 응답에 cors 허용 헤더가 빠지면, 브라우저는 응답을 읽는것을 막음. 클라는 변하지않고 서버만 변하는 이슈가 생길 수 있음.\r

      ex)\r

      ```\r

      await fetch('http://localhost:3000/cart', {\r

      \  method: 'POST',\r

      \  body: new URLSearchParams({ item: '양말', quantity: '1' }),\r

      });\r

      ```\r

      form으로 보내서 cors를 타지 않음 하지만 응답에 Access-Control-Allow-Origin 빠트리면 브라우저에서는 응답은 자바스크립트로 넘기지않음.\r

      \r

      [점검 질문]\r

      프리플라이트를 안타는 POST가 있음 예전에 이미 있던형식으로 아래에 정리함.\r

      \r

      요청 Content-Type | 본문 예시 | 프리플라이트\r

      -- | -- | --\r

      text/plain | 안녕하세요 또는 {\"item\":\"양말\"} | 없음 → 바로 POST\r

      application/x-www-form-urlencoded | item=socks&quantity=1 | 없음 → 바로 POST\r

      multipart/form-data | FormData에 담은 상품명과 사진 | 없음 → 바로 POST\r

      application/json | {\"item\":\"양말\"} | 필요 → OPTIONS 후 POST\r

      application/xml | <item>양말</item> | 필요 → OPTIONS 후 POST\r

      application/octet-stream | 파일의 바이너리 데이터 | 필요 → OPTIONS 후 POST\r

      \r

      표에 의거해 text/plain은 프리플라이트가 발생하지않음, 바디가 json이여도 헤더만 읽고 판단하기때문. 그러나 서버에서 응답형식을 json으로받는걸로 고정하면 해당 post는 실패함. 더불어 성공했어도 위의글처럼 cors허용세팅이 빠진경우 브라우저에서 자바스크립트로 넘기지않음"
  - role: assistant
    text: |-
      정확하게 짚어주셨습니다.

      브라우저는 요청 본문(body)의 내용물이 JSON 형태인지 검사하지 않고, 헤더의 `Content-Type: text/plain`만 보고 단순 요청(CORS safelisted)으로 판별해 프리플라이트(OPTIONS) 없이 바로 POST를 서버에 보냅니다.

      이 때문에 서버가 요청을 수신해 데이터 변경(부수 효과)을 일으킨 뒤 응답을 돌려주더라도, 응답에 `Access-Control-Allow-Origin`이 없다면 브라우저가 자바스크립트(`fetch`)로 결과를 넘기지 않고 에러를 띄웁니다. 즉, '클라이언트는 실패했다고 보는데 서버 상태는 이미 변경된' 상황이 실제로 발생할 수 있습니다.

      프리플라이트 차단과 단순 요청의 응답 차단 차이, 그리고 브라우저가 헤더 기준으로 프리플라이트 여부를 결정하는 규칙을 완벽히 정리하셨습니다.
---

- **확인된 이해** — 오리진과 사이트의 판별 기준(PSL 포함)부터 단순 요청과 프리플라이트(OPTIONS) 발생 조건(헤더 및 Content-Type 차이), Access-Control-Max-Age를 통한 프리플라이트 캐싱 원리까지 구체적인 표와 예시를 들어 명확히 설명했습니다.
- **더 확인할 부분** — 프리플라이트 실패로 실제 요청 자체가 서버에 전달되지 않는 경우와, 단순 요청이 서버에 도달해 실행되었으나 브라우저 단에서 CORS 헤더 미비로 응답 접근만 차단되는 경우의 부수 효과(side-effect) 차이를 비교해 보면 좋습니다.
- **점검 질문** — 교차 오리진으로 Content-Type을 &#39;text/plain&#39;으로 설정하고 본문에 JSON 문자열을 실어 POST 요청을 보낼 때, 브라우저에서 OPTIONS 프리플라이트가 발생할지와 서버에서 요청이 처리되는지 여부를 설명할 수 있나요?
