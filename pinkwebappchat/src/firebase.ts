//261214_JY: firebase 연결 파일_화면 파일마다 초기화하면 같은 코드가 반복됨 + 한곳에서 한 번만 연결하고 auth, db를 꺼내 쓰려고 분리

import { initializeApp } from 'firebase/app'
import {getAuth} from 'firebase/auth'
import {getFirestore} from 'fiebase/firestore'

//261214_JY: 설정값_Firebase 콘솔 > 프로젝트 설정 > 내 앱에서 복사한 값을 그대로 붙여넣기
const firebaseConfig = {
    apikey: '여기에_붙여넣기',
    authDomain:'여기에_붙여넣기',
    projectId: '여기에_붙여넣기',
    storageBucket: '여기에_붙여넣기',
    messagingSenderId: '여기에_붙여넣기',
    appId: '여기에_붙여넣기',
}

const app = initializeApp(firebaseConfig)

//261214_JY: auth(로그인 담당), db(데이터 담당)_다른 파일에서 import 해서 쓰려고 export
export const auth = getAuth(app)
export const db = getFirestore(app)
