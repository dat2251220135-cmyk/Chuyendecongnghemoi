require("dotenv").config();
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

/* ================= DB CONFIG ================= */

const db = mysql.createPool({
  host: process.env.DB_HOST || "host.docker.internal",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "200904",
  database: process.env.DB_NAME || "devops_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// 🔥 DEBUG: in ra DB đang kết nối
console.log("DB CONFIG:", {
  host: process.env.DB_HOST || "host.docker.internal",
  user: process.env.DB_USER || "root",
  database: process.env.DB_NAME || "devops_db",
});

/* ================= CHECK DB ================= */

function checkDB() {
  db.getConnection((err, connection) => {
    if (err) {
      console.log("❌ DB chưa sẵn sàng, thử lại sau 3s...");
      setTimeout(checkDB, 3000);
    } else {
      console.log("✅ Kết nối DB thành công");

      // 🔥 kiểm tra bảng users có tồn tại không
      connection.query("SHOW TABLES", (err, results) => {
        if (err) {
          console.log("❌ Lỗi kiểm tra bảng:", err);
        } else {
          console.log("📦 Tables:", results);
        }
      });

      connection.release();
    }
  });
}

checkDB();

/* ================= API ================= */

// health
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// GET users
app.get("/users", (req, res) => {
  db.query("SELECT id, name, email, `class` FROM users", (err, result) => {
    if (err) {
      console.log("❌ Lỗi SQL GET:", err);
      return res.status(500).json({ error: err.message });
    }
    res.json(result);
  });
});

// POST users
app.post("/users", (req, res) => {
  const { name, email, class: userClass } = req.body;

  if (!name || !email || !userClass) {
    return res.status(400).json({ error: "Thiếu dữ liệu" });
  }

  db.query(
    "INSERT INTO users (name, email, `class`) VALUES (?, ?, ?)",
    [name, email, userClass],
    (err) => {
      if (err) {
        console.log("❌ Insert lỗi:", err);

        if (err.code === "ER_DUP_ENTRY") {
          return res.status(400).json({ error: "Email đã tồn tại" });
        }

        return res.status(500).json({ error: err.message });
      }

      res.json({ message: "Thêm thành công" });
    }
  );
});

// DELETE user
app.delete("/users/:id", (req, res) => {
  const id = req.params.id;

  db.query("DELETE FROM users WHERE id = ?", [id], (err) => {
    if (err) {
      console.log("Delete lỗi:", err);
      return res.status(500).json({ error: err.message });
    }

    res.json({ message: "Xóa thành công" });
  });
});

/* ================= START SERVER ================= */

app.listen(process.env.PORT || 5000, () => {
  console.log("Server running...");
});