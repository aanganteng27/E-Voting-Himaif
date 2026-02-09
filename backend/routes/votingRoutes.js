const express = require("express")
const router = express.Router()
const sequelize = require("../db")
const { verifyToken, isAdmin } = require("../middleware/authMiddleware")

/* =======================================================
   HELPER WIB (FINAL — NO UTC SHIFT, NO BUG)
======================================================= */

// timestamp sekarang (WIB murni)
const nowTs = () => Date.now()

// parse DATETIME MySQL → timestamp (anggap WIB)
const parseWIBts = (v) => {
  if (!v) return null

  // kalau dari Sequelize sudah Date
  if (v instanceof Date) {
    return v.getTime()
  }

  // string "YYYY-MM-DD HH:mm:ss"
  if (typeof v === "string") {
    const [date, time] = v.split(" ")
    const [Y, M, D] = date.split("-").map(Number)
    const [h, m, s] = time.split(":").map(Number)

    // langsung Date lokal (WIB)
    return new Date(Y, M - 1, D, h, m, s).getTime()
  }

  return null
}

/* =======================================================
   GET /api/voting/status
======================================================= */
router.get("/status", async (req, res) => {
  try {
    console.log("\n==============================")
    console.log("📡 /api/voting/status HIT")

    const now = nowTs()
    console.log(
      "⏰ Server Time (WIB):",
      new Date(now).toLocaleString("id-ID")
    )

    const [rows] = await sequelize.query(
      "SELECT * FROM voting_status WHERE id = 1 LIMIT 1"
    )

    if (!rows.length) {
      return res.status(404).json({ message: "Voting status tidak ditemukan" })
    }

    const voting = rows[0]

    const startTs = parseWIBts(voting.voting_start)
    const endTs = parseWIBts(voting.voting_end)

    let isOpen = voting.is_open === 1
    const mode = voting.mode || "MANUAL"

    console.log("📦 DB DATA:")
    console.log("   is_open :", voting.is_open)
    console.log("   mode    :", mode)
    console.log(
      "   start   :",
      startTs ? new Date(startTs).toLocaleString("id-ID") : null
    )
    console.log(
      "   end     :",
      endTs ? new Date(endTs).toLocaleString("id-ID") : null
    )

    /* ===============================
       🔥 AUTO MODE (FIX REAL)
    ============================== */
    if (mode === "AUTO" && startTs && endTs) {
      console.log("⚙️ MODE: AUTO")

      // AUTO OPEN
      if (now >= startTs && now < endTs && !isOpen) {
        console.log("🔥 AUTO OPEN TRIGGERED")

        await sequelize.query(
          `UPDATE voting_status
           SET is_open = 1,
               updated_at = NOW()
           WHERE id = 1`
        )

        isOpen = true
      }

      // AUTO CLOSE
      if (now >= endTs && isOpen) {
        console.log("🧊 AUTO CLOSE TRIGGERED")

        await sequelize.query(
          `UPDATE voting_status
           SET is_open = 0,
               updated_at = NOW()
           WHERE id = 1`
        )

        isOpen = false
      }
    }

    console.log("✅ FINAL STATUS:")
    console.log("   isOpen :", isOpen)
    console.log("==============================\n")

    res.json({
      isOpen,
      votingStart: voting.voting_start,
      votingEnd: voting.voting_end,
      mode,
      serverTime: new Date(now),
    })
  } catch (err) {
    console.error("❌ STATUS ERROR:", err)
    res.status(500).json({ message: "Gagal fetch status voting" })
  }
})

/* =======================================================
   POST /api/voting/schedule
======================================================= */
router.post("/schedule", verifyToken, isAdmin, async (req, res) => {
  try {
    const { votingStart, votingEnd } = req.body

    if (!votingStart || !votingEnd) {
      return res.status(400).json({ message: "Jadwal tidak lengkap" })
    }

    const startTs = parseWIBts(votingStart)
    const endTs = parseWIBts(votingEnd)

    if (startTs >= endTs) {
      return res
        .status(400)
        .json({ message: "Waktu mulai harus < waktu selesai" })
    }

    await sequelize.query(
      `UPDATE voting_status
       SET voting_start = ?,
           voting_end   = ?,
           is_open      = 0,
           mode         = 'AUTO',
           updated_at   = NOW()
       WHERE id = 1`,
      { replacements: [votingStart, votingEnd] }
    )

    res.json({ message: "Jadwal voting disimpan", mode: "AUTO" })
  } catch (err) {
    res.status(500).json({ message: "Gagal set jadwal" })
  }
})

/* =======================================================
   MANUAL OPEN / CLOSE
======================================================= */
router.post("/open", verifyToken, isAdmin, async (req, res) => {
  await sequelize.query(
    `UPDATE voting_status
     SET is_open = 1,
         voting_start = NULL,
         voting_end   = NULL,
         mode         = 'MANUAL',
         updated_at   = NOW()
     WHERE id = 1`
  )

  res.json({ isOpen: true, mode: "MANUAL" })
})

router.post("/close", verifyToken, isAdmin, async (req, res) => {
  await sequelize.query(
    `UPDATE voting_status
     SET is_open = 0,
         voting_start = NULL,
         voting_end   = NULL,
         mode         = 'MANUAL',
         updated_at   = NOW()
     WHERE id = 1`
  )

  res.json({ isOpen: false, mode: "MANUAL" })
})

router.post("/clear-schedule", verifyToken, isAdmin, async (req, res) => {
  await sequelize.query(
    `UPDATE voting_status
     SET voting_start = NULL,
         voting_end   = NULL,
         mode         = 'MANUAL',
         updated_at   = NOW()
     WHERE id = 1`
  )

  res.json({ message: "Jadwal voting dihapus", mode: "MANUAL" })
})

module.exports = router
