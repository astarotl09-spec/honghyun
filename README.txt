디스코드 인증봇 사용법

흐름:
인증 신청 버튼 클릭
→ 모달 입력
→ 개인 인증방 생성
→ 관리자 승인/거절
→ 승인 시 인증완료 역할 지급
→ 인증방 자동 삭제

설치:
1. Node.js 18 이상 설치
2. 이 폴더에서 터미널 열기
3. npm install
4. .env.example 파일 이름을 .env 로 변경
5. .env 안에 ID/토큰 입력
6. npm start

필수 봇 권한:
- View Channels
- Send Messages
- Manage Channels
- Manage Roles
- Read Message History

주의:
봇 역할이 '인증완료' 역할보다 위에 있어야 역할 지급이 됩니다.

채널 권한 추천:
@everyone:
- 일반 채널 보기 OFF
- 인증 채널 보기 ON

인증완료 역할:
- 일반 채널 보기 ON
- 인증 채널 보기 OFF 선택 가능
