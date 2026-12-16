import { signInAnonymously } from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db } from './firebase.ts'

// 261214_JY: 로그인 화면 그리기_main.ts에 다 쓰면 파일이 길어짐 + 화면 하나당 파일 하나로 나눠서 찾기 쉽게 함
// onEnter: 입장에 성공하면 불러줄 함수 (main.ts에서 넘겨준다)
export function renderLogin(app: HTMLDivElement, onEnter: () => void) {
  app.innerHTML = `
    <section class="login">
      <h1 class="login-title">Pink Chat</h1>
      <form class="login-form">
        <input class="login-input" id="code" placeholder="Invite code" required />
        <input class="login-input" id="nickname" placeholder="Nickname" maxlength="12" required />
        <p class="login-error"></p>
        <button class="login-button" type="submit">Enter</button>
      </form>
    </section>
  `

  const form = app.querySelector<HTMLFormElement>('.login-form')!
  const codeInput = app.querySelector<HTMLInputElement>('#code')!
  const nicknameInput = app.querySelector<HTMLInputElement>('#nickname')!
  const errorText = app.querySelector<HTMLParagraphElement>('.login-error')!
  const button = app.querySelector<HTMLButtonElement>('.login-button')!

  form.addEventListener('submit', async (event) => {
    // 261214_JY: 새로고침 막기_form은 제출하면 페이지를 새로고침함 + 우리가 직접 처리하려고 기본 동작을 끔
    event.preventDefault()

    const code = codeInput.value.trim()
    const nickname = nicknameInput.value.trim()

    // 261214_JY: 버튼 잠그기_기다리는 동안 여러 번 누르면 요청이 여러 번 감 + 처리 중에는 못 누르게 함
    button.disabled = true
    errorText.textContent = ''

    try {
      // 261214_JY: 익명 로그인_이메일/비밀번호 가입은 닉네임만으로 입장하는 목표와 안 맞음 + 가입 없이 사용자 고유 ID(uid)를 받으려고 사용
      const result = await signInAnonymously(auth)
      const uid = result.user.uid

      // 261214_JY: 입장 코드 확인_코드를 소스에 적으면 누구나 볼 수 있음 + Firestore의 config/invite 문서와 비교
      const inviteSnap = await getDoc(doc(db, 'config', 'invite'))
      if (inviteSnap.data()?.code !== code) {
        errorText.textContent = 'Wrong invite code'
        return
      }

      // 261214_JY: 닉네임 중복 확인_users 전체를 검색하면 느리고 복잡함 + 닉네임을 문서 ID로 쓰면 문서가 있는지만 보면 됨
      const nicknameRef = doc(db, 'nicknames', nickname)
      const nicknameSnap = await getDoc(nicknameRef)
      if (nicknameSnap.exists()) {
        errorText.textContent = 'That nickname is already taken'
        return
      }

      // 261214_JY: 닉네임 저장_nicknames는 중복 방지용, users는 내 정보용으로 두 곳에 저장
      await setDoc(nicknameRef, { uid: uid })
      await setDoc(doc(db, 'users', uid), { nickname: nickname })

      onEnter()
    } catch (error) {
      // 261214_JY: 에러 처리_인터넷이 끊기면 화면이 멈춘 것처럼 보임 + 사용자에게 문구로 알려줌
      console.error(error)
      errorText.textContent = 'Something went wrong. Please try again.'
    } finally {
      // 성공하든 실패하든 마지막에 버튼을 다시 풀어준다
      button.disabled = false
    }
  })
}
