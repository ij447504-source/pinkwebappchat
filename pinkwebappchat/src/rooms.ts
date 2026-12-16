import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase.ts'

// 261216_JY: 대화방 목록 화면_방이 여러 개라 들어갈 방을 고르는 화면이 필요함 + 화면 하나당 파일 하나 규칙대로 분리
// 돌려주는 값: 실시간 구독을 끊는 함수 (main.ts가 다른 화면으로 갈 때 불러준다)
export function renderRooms(app: HTMLDivElement): () => void {
  app.innerHTML = `
    <section class="rooms">
      <h1 class="rooms-title">Rooms</h1>
      <ul class="room-list"></ul>
      <form class="room-form">
        <input class="room-input" placeholder="New room name" maxlength="20" required />
        <button class="room-button" type="submit">Create</button>
      </form>
    </section>
  `

  const list = app.querySelector<HTMLUListElement>('.room-list')!
  const form = app.querySelector<HTMLFormElement>('.room-form')!
  const input = app.querySelector<HTMLInputElement>('.room-input')!

  // 261216_JY: 실시간 목록_getDoc은 한 번만 읽어서 다른 사람이 만든 방이 안 보임 + onSnapshot으로 바뀔 때마다 다시 그림
  const roomsQuery = query(collection(db, 'rooms'), orderBy('createdAt', 'desc'))
  const unsubscribe = onSnapshot(roomsQuery, (snapshot) => {
    list.innerHTML = ''

    if (snapshot.empty) {
      list.innerHTML = '<li class="room-empty">No rooms yet. Create one!</li>'
      return
    }

    snapshot.forEach((roomDoc) => {
      // 261216_JY: textContent 사용_방 이름을 innerHTML로 넣으면 <script> 같은 글자가 코드로 실행될 수 있음 + 글자 그대로만 보이게 함
      const item = document.createElement('li')
      const link = document.createElement('a')
      link.className = 'room-link'
      link.href = `#/chat/${roomDoc.id}`
      link.textContent = roomDoc.data().name
      item.append(link)
      list.append(item)
    })
  })

  form.addEventListener('submit', async (event) => {
    event.preventDefault()

    const name = input.value.trim()
    if (!name) return
    input.value = ''

    // 261216_JY: 방 만들기_문서 ID는 Firestore가 자동으로 만들어 줌 + 시간은 서버 시간으로 저장해야 사람마다 시계가 달라도 순서가 맞음
    await addDoc(collection(db, 'rooms'), { name: name, createdAt: serverTimestamp() })
  })

  return unsubscribe
}
