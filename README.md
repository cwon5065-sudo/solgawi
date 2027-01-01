# 솔가위

해가 지기 전에 소나무 분재를 목표 수형에 맞춰 다듬는 픽셀아트 브라우저 게임입니다.

**[▶ 플레이하기](https://cwon5065-sudo.github.io/solgawi/)**

![타이틀 화면](title.png)
![3단계 플레이 화면](play.png)

## 하는 법

| 도구 | 키 | 쓰임 |
|---|---|---|
| 가위 | 1 | 누르고 있으면 연두색으로 웃자란 잎을 자릅니다 |
| 철사 | 2 | 어긋난 가지를 끌어 점선 자리로 휩니다 |
| 물 | 3 | 잃은 잎을 되살립니다. 12초마다 한 칸씩 찹니다 |

- 목표와 50% 맞으면 통과, 75%와 90%에서 별이 늘어납니다.
- 까치와 참새는 눌러서 쫓습니다. 돌풍은 2초 전에 작은 바람으로 알려줍니다.
- 완성 Enter · 다시 하기 R · 점선 G · 소리 M · 처음으로 Esc

여덟 수형: 직간, 모양목, 사간, 문인목, 현애, 쌍간, 취류, 노송

## 고치고 다시 만들기

`index.html`은 게임 전체가 담긴 완성본입니다. 직접 고치지 말고 `source/`를 고친 뒤 다시 만듭니다.

```sh
npm install
npm run build   # source/ → index.html
```

| 파일 | 내용 |
|---|---|
| `source/src/levels.js` | 단계별 수형, 제한 시간, 방해 요소의 시작과 간격, 별 기준(`PASS`) |
| `source/src/hazards.js` | 새, 돌풍, 송충이, 소나기. 마릿수 확률은 `FLOCK` |
| `source/main.js` | 게임 진행과 입력. 물 충전 시간은 `REFILL` |
| `source/src/hud.js` | 화면 글자와 버튼 |

새로운 한글을 화면에 쓰면 `npm run font`로 글꼴을 다시 뽑은 뒤 빌드합니다.

## 사용한 것

- 엔진: [pixelcore](https://github.com/xikhar/pixelcore) (MIT, `licenses/pixelcore-MIT.txt`). 그림자 계산(`engine/gfx/passes/sun.js`)을 가볍게 고쳐 썼습니다.
- 글꼴: [Galmuri](https://github.com/quiple/galmuri) (SIL OFL 1.1, `licenses/Galmuri-OFL.md`)
