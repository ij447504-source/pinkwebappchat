import { addDoc, collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore'
import { auth, db } from './firebase.ts'

// 261216_JY: 채팅 화면_방마다 메시지를 주고받는 화면 + roomId로 어느 방인지 받음
// 돌려주는 값: 실시간 구독을 끊는 함수 (main.ts가 다른 화면으로 갈 때 불러준다)
export function renderChat(app: HTMLDivElement, roomId: string): () => void {
  app.innerHTML = `
    <section class="chat">
      <header class="chat-header">
        <a class="chat-back" href="#/rooms">←</a>
        <h1 class="chat-title"></h1>
      </header>
      <ul class="chat-list"></ul>
      <form class="chat-form">
        <input class="chat-input" placeholder="Message" maxlength="500" autocomplete="off" required />
        <button class="chat-button" type="submit">Send</button>
      </form>
    </section>
  `

  const title = app.querySelector<HTMLHeadingElement>('.chat-title')!
  const list = app.querySelector<HTMLUListElement>('.chat-list')!
  const form = app.querySelector<HTMLFormElement>('.chat-form')!
  const input = app.querySelector<HTMLInputElement>('.chat-input')!

  // main.ts가 입장한 사람만 이 화면으로 보내므로 로그인 정보가 항상 있다
  const uid = auth.currentUser!.uid

  // 261216_JY: 방 이름 표시_주소에는 방 ID만 있음 + rooms 문서에서 이름을 읽어 옴
  getDoc(doc(db, 'rooms', roomId)).then((roomSnap) => {
    title.textContent = roomSnap.data()?.name ?? 'Unknown room'
  })

  // 261216_JY: 내 닉네임_메시지마다 보낸 사람 이름을 같이 저장해야 목록에서 바로 보여줄 수 있음 + users 문서에서 한 번만 읽어 둠
  const nicknamePromise = getDoc(doc(db, 'users', uid)).then((userSnap) => userSnap.data()?.nickname ?? '')

  // 261216_JY: 실시간 메시지_새로고침 없이 상대 메시지가 바로 보여야 함 + onSnapshot으로 메시지가 추가될 때마다 다시 그림
  const messagesQuery = query(collection(db, 'rooms', roomId, 'messages'), orderBy('createdAt'))
  const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
    list.innerHTML = ''

    snapshot.forEach((messageDoc) => {
      const message = messageDoc.data()

      // 내가 보낸 메시지는 mine 클래스를 붙여서 오른쪽에 보여준다
      const item = document.createElement('li')
      item.className = message.uid === uid ? 'chat-message mine' : 'chat-message'

      // 261216_JY: textContent 사용_메시지를 innerHTML로 넣으면 <script> 같은 글자가 코드로 실행될 수 있음 + 글자 그대로만 보이게 함
      const name = document.createElement('span')
      name.className = 'chat-nickname'
      name.textContent = message.nickname

      const text = document.createElement('p')
      text.className = 'chat-text'
      text.textContent = message.text

      item.append(name, text)
      list.append(item)
    })

    // 261216_JY: 맨 아래로 스크롤_새 메시지는 아래에 붙는데 화면이 위에 머물러 있음 + 그릴 때마다 맨 아래로 내림
    list.scrollTop = list.scrollHeight
  })

  form.addEventListener('submit', async (event) => {
    event.preventDefault()

    const text = input.value.trim()
    if (!text) return
    // 261216_JY: 입력칸 먼저 비우기_저장이 끝날 때까지 기다리면 글자가 남아 있어서 느려 보임 + 바로 비워 줌
    input.value = ''

    const nickname = await nicknamePromise
    await addDoc(collection(db, 'rooms', roomId, 'messages'), {
      text: text,
      uid: uid,
      nickname: nickname,
      createdAt: serverTimestamp(),
    })
  })

  return unsubscribe
}
