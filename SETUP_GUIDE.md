# 📚 곱셈 연습 게임 - 상세 설정 가이드

## 🚀 빠른 시작 가이드

### 1단계: 프로젝트 다운로드 및 설치

```bash
# 프로젝트 클론 (또는 다운로드)
git clone https://github.com/[your-username]/multiplication-practice.git
cd multiplication-practice

# 의존성 설치
npm install
```

### 2단계: Firebase 프로젝트 생성

1. **Firebase Console 접속**
   - https://console.firebase.google.com 접속
   - Google 계정으로 로그인

2. **새 프로젝트 생성**
   - "프로젝트 만들기" 클릭
   - 프로젝트 이름: `multiplication-practice` (원하는 이름 사용 가능)
   - Google Analytics: 선택사항 (추천: 활성화)
   - 프로젝트 생성 완료 대기

### 3단계: Firebase 앱 등록 및 설정

1. **웹 앱 추가**
   - Firebase 콘솔 대시보드에서 </> (웹) 아이콘 클릭
   - 앱 닉네임: "곱셈 연습 게임"
   - "Firebase Hosting 설정" 체크
   - "앱 등록" 클릭

2. **Firebase SDK 설정 복사**
   ```javascript
   const firebaseConfig = {
     apiKey: "AIzaSy...",
     authDomain: "multiplication-practice.firebaseapp.com",
     projectId: "multiplication-practice",
     storageBucket: "multiplication-practice.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abcdef",
     measurementId: "G-XXXXXXXXXX"
   };
   ```

3. **.env 파일 생성**
   - 프로젝트 루트에 `.env` 파일 생성
   - `.env.example` 파일의 내용을 복사
   - Firebase 설정 값으로 교체:

   ```env
   REACT_APP_FIREBASE_API_KEY=AIzaSy...
   REACT_APP_FIREBASE_AUTH_DOMAIN=multiplication-practice.firebaseapp.com
   REACT_APP_FIREBASE_PROJECT_ID=multiplication-practice
   REACT_APP_FIREBASE_STORAGE_BUCKET=multiplication-practice.appspot.com
   REACT_APP_FIREBASE_MESSAGING_SENDER_ID=123456789
   REACT_APP_FIREBASE_APP_ID=1:123456789:web:abcdef
   REACT_APP_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX
   ```

### 4단계: Firestore Database 설정

1. **Firestore 활성화**
   - Firebase 콘솔 좌측 메뉴에서 "Firestore Database" 클릭
   - "데이터베이스 만들기" 클릭
   - 보안 규칙: "테스트 모드에서 시작" 선택 (나중에 수정)
   - 위치: "asia-northeast3 (Seoul)" 선택
   - "사용 설정" 클릭

2. **보안 규칙 업데이트**
   - Firestore 콘솔에서 "규칙" 탭 클릭
   - 다음 규칙으로 교체:

   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /gameRecords/{document} {
         allow read: if true;
         allow create: if request.auth != null;
         allow update, delete: if request.auth != null 
           && request.auth.uid == resource.data.userId;
       }
       
       match /leaderboard/{userId} {
         allow read: if true;
         allow write: if request.auth != null 
           && request.auth.uid == userId;
       }
       
       match /users/{userId} {
         allow read: if true;
         allow write: if request.auth != null 
           && request.auth.uid == userId;
       }
     }
   }
   ```
   - "게시" 클릭

### 5단계: Authentication 설정

1. **Authentication 활성화**
   - Firebase 콘솔에서 "Authentication" 클릭
   - "시작하기" 클릭

2. **익명 로그인 활성화**
   - "Sign-in method" 탭 클릭
   - "익명" 선택
   - "사용 설정" 토글 활성화
   - "저장" 클릭

3. **(선택사항) Google 로그인 활성화**
   - "새 공급업체 추가" 클릭
   - "Google" 선택
   - "사용 설정" 토글 활성화
   - 프로젝트 지원 이메일 설정
   - "저장" 클릭

### 6단계: 로컬 테스트

```bash
# 개발 서버 시작
npm start
```

브라우저에서 http://localhost:3000 접속하여 테스트

### 7단계: GitHub 업로드

1. **GitHub 저장소 생성**
   - GitHub.com에 로그인
   - "New repository" 클릭
   - Repository name: `multiplication-practice`
   - Public/Private 선택
   - "Create repository" 클릭

2. **코드 업로드**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: 3학년 곱셈 연습 게임"
   git branch -M main
   git remote add origin https://github.com/[your-username]/multiplication-practice.git
   git push -u origin main
   ```

### 8단계: Firebase Hosting 배포

1. **Firebase CLI 설치**
   ```bash
   npm install -g firebase-tools
   ```

2. **Firebase 로그인**
   ```bash
   firebase login
   ```

3. **Firebase 프로젝트 초기화**
   ```bash
   firebase init
   ```
   선택 옵션:
   - Firestore: Y
   - Hosting: Y
   - 기존 프로젝트 선택
   - Public directory: `build`
   - Single-page app: Y
   - GitHub Actions: N (나중에 설정 가능)

4. **빌드 및 배포**
   ```bash
   npm run build
   firebase deploy
   ```

5. **배포 확인**
   - 배포 완료 후 제공되는 URL로 접속
   - 예: https://multiplication-practice.web.app

## 🔧 고급 설정

### GitHub Actions 자동 배포 설정

1. **Firebase 서비스 계정 키 생성**
   - Firebase 콘솔 > 프로젝트 설정 > 서비스 계정
   - "새 비공개 키 생성" 클릭
   - JSON 파일 다운로드

2. **GitHub Secrets 설정**
   - GitHub 저장소 > Settings > Secrets and variables > Actions
   - "New repository secret" 클릭
   - Name: `FIREBASE_SERVICE_ACCOUNT`
   - Value: 다운로드한 JSON 파일 내용 전체 복사/붙여넣기

3. **워크플로우 파일 생성**
   `.github/workflows/firebase-hosting.yml` 파일 생성:

   ```yaml
   name: Deploy to Firebase Hosting on merge
   'on':
     push:
       branches:
         - main
   jobs:
     build_and_deploy:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v3
         - uses: actions/setup-node@v3
           with:
             node-version: '18'
         - run: npm ci
         - run: npm run build
         - uses: FirebaseExtended/action-hosting-deploy@v0
           with:
             repoToken: '${{ secrets.GITHUB_TOKEN }}'
             firebaseServiceAccount: '${{ secrets.FIREBASE_SERVICE_ACCOUNT }}'
             channelId: live
             projectId: multiplication-practice
   ```

### 커스텀 도메인 설정

1. Firebase 콘솔 > Hosting
2. "도메인 추가" 클릭
3. 도메인 입력 (예: game.yourdomain.com)
4. DNS 레코드 설정 지침 따르기

## 🐛 문제 해결

### 자주 발생하는 문제와 해결방법

#### 1. Firebase 연결 오류
```
Error: Failed to get document because the client is offline
```
**해결방법:**
- 인터넷 연결 확인
- Firebase 프로젝트 ID 확인
- .env 파일의 설정값 확인

#### 2. 빌드 오류
```
Module not found: Can't resolve 'firebase/app'
```
**해결방법:**
```bash
rm -rf node_modules package-lock.json
npm install
```

#### 3. 배포 오류
```
Error: HTTP Error: 403, Permission denied
```
**해결방법:**
```bash
firebase login --reauth
firebase use --clear
firebase use [project-id]
```

#### 4. Firestore 권한 오류
```
Missing or insufficient permissions
```
**해결방법:**
- Firestore 보안 규칙 확인
- Authentication 설정 확인

## 📱 모바일 최적화

### PWA 설정
`public/manifest.json` 파일 생성:
```json
{
  "short_name": "곱셈게임",
  "name": "3학년 곱셈 연습 게임",
  "icons": [
    {
      "src": "favicon.ico",
      "sizes": "64x64 32x32 24x24 16x16",
      "type": "image/x-icon"
    }
  ],
  "start_url": ".",
  "display": "standalone",
  "theme_color": "#667eea",
  "background_color": "#ffffff"
}
```

## 📊 분석 및 모니터링

### Google Analytics 활용
1. Firebase 콘솔 > Analytics
2. 이벤트 탭에서 사용자 행동 분석
3. 사용자 속성에서 사용자 분포 확인

### Performance Monitoring
1. Firebase 콘솔 > Performance
2. 페이지 로드 시간 모니터링
3. 네트워크 요청 성능 확인

## 🔒 보안 체크리스트

- [ ] .env 파일이 .gitignore에 포함되어 있는지 확인
- [ ] Firebase 보안 규칙이 적절히 설정되어 있는지 확인
- [ ] API 키가 도메인 제한되어 있는지 확인
- [ ] HTTPS가 활성화되어 있는지 확인
- [ ] 사용자 입력값 검증이 되어 있는지 확인

## 📞 지원 및 문의

- GitHub Issues: https://github.com/[your-username]/multiplication-practice/issues
- Firebase 지원: https://firebase.google.com/support
- React 문서: https://reactjs.org/docs

## 🎉 완료!

축하합니다! 이제 3학년 곱셈 연습 게임이 완전히 설정되었습니다.
학생들이 즐겁게 학습할 수 있기를 바랍니다!
