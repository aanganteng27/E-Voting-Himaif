// hash.js
const bcrypt = require("bcryptjs");

(async () => {
  const plain = "admin123"; // password yang ingin dijadikan hash
  const hash = await bcrypt.hash(plain, 10); // 10 = salt rounds
  console.log("Hash password:", hash);
})();
