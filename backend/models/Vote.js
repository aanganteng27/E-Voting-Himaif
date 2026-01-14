const db = require("./db");

const Vote = {
  // CEK SUDAH VOTE ATAU BELUM
  hasVoted: async (userId) => {
    const [rows] = await db.execute(
      "SELECT id FROM votes WHERE user_id = ?",
      [userId]
    );
    return rows.length > 0;
  },

  // SIMPAN VOTE
  vote: async (userId, candidateId) => {
    const sql = `
      INSERT INTO votes (user_id, candidate_id)
      VALUES (?, ?)
    `;
    const [result] = await db.execute(sql, [
      userId,
      candidateId,
    ]);
    return result;
  },

  // HASIL VOTING
  getResult: async () => {
    const sql = `
      SELECT 
        c.id,
        c.name,
        c.photo,
        COUNT(v.id) AS total_votes
      FROM candidates c
      LEFT JOIN votes v ON c.id = v.candidate_id
      GROUP BY c.id
      ORDER BY total_votes DESC
    `;
    const [rows] = await db.execute(sql);
    return rows;
  },
};

module.exports = Vote;
