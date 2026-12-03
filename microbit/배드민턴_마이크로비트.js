// 블록 배드민턴 — 마이크로비트 라켓 프로그램 (MakeCode). 블록 비치발리볼과 같은 프로그램이라 그대로 써도 된다
// 쓰는 법:
//  1. makecode.microbit.org 에서 새 프로젝트 → 오른쪽 위 '확장(Extensions)'에서 bluetooth 추가
//     (radio 확장을 지워도 되냐고 물으면 '예')
//  2. 위쪽 'JavaScript' 탭을 누르고 이 파일 내용을 모두 붙여 넣기 → 'Blocks' 탭으로 돌아가면 블록으로 보인다
//  3. 톱니바퀴 → 프로젝트 설정 → 'No Pairing Required: Anyone can connect via Bluetooth' 켜기
//  4. 다운로드해서 마이크로비트(V2)에 넣기. 화면에 하트가 보이면 게임에서 '🎮 연결하기'
//
// 보내는 형식: x,y,A,B,다섯째값 (블록 대시 레이스·비치발리볼과 같음)
//  - x, y: 기울기 (mg)          → 이동 (앞으로 기울이면 네트 쪽, 뒤로 기울이면 뒤쪽)
//  - A, B: 버튼 (0 또는 1)       → 둘 다 치기 (보통 세기)
//  - 다섯째값: 로고를 만지면 1, 아니면 흔든 힘(strength, 가만히 있으면 약 1000)
//              → 1 = 치기, 라켓처럼 휘둘러 1900 넘게 튀면 = 휘둘러 치기
//                살짝(1900~2600mg) = 드롭·푸시·헤어핀, 세게(2600mg 넘게) = 스매시·클리어·드라이브·리프트
// 게임이 연결되면 선수 번호(1~4)를 보내 주고, 마이크로비트 화면에 그 번호가 나온다.

let player = 0
bluetooth.startUartService()
basic.showIcon(IconNames.Heart)

bluetooth.onBluetoothConnected(function () {
    basic.showIcon(IconNames.Yes)
})
bluetooth.onBluetoothDisconnected(function () {
    player = 0
    basic.showIcon(IconNames.Heart)
})
bluetooth.onUartDataReceived(serial.delimiters(Delimiters.NewLine), function () {
    player = parseInt(bluetooth.uartReadUntil(serial.delimiters(Delimiters.NewLine)))
    basic.showNumber(player)
})

basic.forever(function () {
    let fifth = input.acceleration(Dimension.Strength)
    if (input.logoIsPressed()) {
        fifth = 1
    }
    let a = 0
    if (input.buttonIsPressed(Button.A)) {
        a = 1
    }
    let b = 0
    if (input.buttonIsPressed(Button.B)) {
        b = 1
    }
    bluetooth.uartWriteLine("" + input.acceleration(Dimension.X) + "," + input.acceleration(Dimension.Y) + "," + a + "," + b + "," + fifth)
    basic.pause(30)
})
