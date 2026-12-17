// إعدادات الموقع
// firebase: بيانات مشروع Firebase (عامة ومو سرية، والحماية في قواعد Firestore)
// admins: الحسابات المسموح لها تعدّل المنيو. لإضافة موظف: أضف إيميله هنا وفي قواعد Firestore
export const CONFIG = {
  firebase: {
    apiKey: 'AIzaSyARdCrzz80qlNc5a2vLIjnLvdBylJqTosY',
    authDomain: 'thehbt-menu.firebaseapp.com',
    projectId: 'thehbt-menu',
    storageBucket: 'thehbt-menu.firebasestorage.app',
    messagingSenderId: '34676300981',
    appId: '1:34676300981:web:b5efa8c4ba020b181d32fc'
  },
  admins: ['mixicecafe@gmail.com'],
  siteUrl: 'https://thehbt.github.io/' // رابط مجاني من GitHub Pages (منظمة thehbt). لو اشترينا دومين لاحقاً يتغير هنا
};
