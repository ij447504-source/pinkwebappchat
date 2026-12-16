import './style.css'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from './firebase.ts'
import { renderLogin } from './login.ts'
import { renderRooms } from './rooms.ts'
import { renderChat } from './chat.ts'

// 261214_JY: 화면을 그릴 자리_index.html의 <div id="app"> 하나에 화면을 바꿔 끼우려고 미리 찾아 둠
const app = document.querySelector<HTMLDivElement>('#app')!

// 261214_JY: 입장 여부_화면을 바꿀 때마다 DB에 물어보면 느림 + 변수에 한 번만 저장해 두고 재사용
let entered = false

// 261216_JY: 화면 정리 함수_목록/채팅 화면은 실시간 구독(onSnapshot)을 켜 둠 + 다른 화면으로 가도 계속 받으면 낭비라서 끊는 함수를 보관
let cleanup: (() => void) | null = null

// 261214_JY: 해시 라우터_html 파일을 화면마다 만들면 이동할 때 새로고침됨 + 주소의 # 뒷부분만 보고 화면을 교체하려고 사용
function render() {
  // 이전 화면의 실시간 구독을 먼저 끊는다
  cleanup?.()
  cleanup = null

  const hash = location.hash

  // 입장 전이면 어떤 주소로 와도 로그인 화면으로 보낸다
  if (!entered) {
    if (hash !== '#/login') {
      location.hash = '#/login' // 주소가 바뀌면 hashchange가 render를 다시 불러준다
      return
    }
    renderLogin(app, onEnter)
    return
  }

  if (hash === '#/rooms') {
    cleanup = renderRooms(app)
    return
  }

  // 261216_JY: 채팅방 주소_방마다 화면 파일을 만들 수 없음 + #/chat/ 뒤에 방 ID를 붙여서 어느 방인지 구분
  if (hash.startsWith('#/chat/')) {
    const roomId = hash.slice('#/chat/'.length)
    cleanup = renderChat(app, roomId)
    return
  }

  // 입장했는데 모르는 주소면 대화방 목록으로 보낸다
  location.hash = '#/rooms'
}

// 261214_JY: 입장 성공 처리_login.ts는 main.ts의 entered를 직접 못 바꿈 + 함수를 넘겨줘서 성공했을 때 불러달라고 함
function onEnter() {
  entered = true
  location.hash = '#/rooms'
}

// 261214_JY: 자동 입장_새로고침하면 변수(entered)가 초기화됨 + Firebase가 기억한 로그인 정보로 users 문서가 있는지 다시 확인
async function start() {
  await auth.authStateReady() // Firebase가 저장된 로그인 정보를 다 읽을 때까지 기다린다
  const user = auth.currentUser

  if (user) {
    const userSnap = await getDoc(doc(db, 'users', user.uid))
    entered = userSnap.exists() // 닉네임까지 저장한 사람만 입장한 것으로 본다
  }

  window.addEventListener('hashchange', render)
  render()
}

start()