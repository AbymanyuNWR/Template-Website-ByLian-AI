// ============================================================
// ByLian AI – MongoDB Initialization Script
// Berjalan saat container pertama kali dibuat
// Membuat user aplikasi dengan permission yang tepat
// ============================================================

// Buat database bylianai
db = db.getSiblingDB('bylianai');

// Buat user aplikasi dengan akses read/write ke database bylianai
db.createUser({
  user: 'bylianai',
  pwd: 'bylianai123', // akan di-override oleh env var di production
  roles: [
    {
      role: 'readWrite',
      db: 'bylianai',
    },
  ],
});

// Buat collection awal agar database terdeteksi
db.createCollection('users');
db.createCollection('chats');
db.createCollection('prompts');
db.createCollection('usages');
db.createCollection('subscriptions');
db.createCollection('refundrequests');
db.createCollection('teamworkspaces');
db.createCollection('auditlogs');

print('✅ ByLian AI – MongoDB initialized successfully');
