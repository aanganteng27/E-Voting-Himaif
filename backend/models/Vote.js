const sequelize = require("./db");

const Vote = {
  // ======================
  // CEK SUDAH VOTE ATAU BELUM
  // ======================
  hasVoted: async (userId) => {
    const [rows] = await sequelize.query(
      "SELECT id FROM votes WHERE user_id = ?",
      { replacements: [userId] }
    );
    return rows.length > 0;
  },

  // ======================
  // SIMPAN VOTE
  // ======================
  vote: async (userId, candidateId) => {
    const [result] = await sequelize.query(
      "INSERT INTO votes (user_id, candidate_id) VALUES (?, ?)",
      { replacements: [userId, candidateId] }
    );
    return result;
  },

  // ======================
  // HASIL VOTING + FOTO + PERSEN
  // ======================
  getResult: async () => {
    const [rows] = await sequelize.query(`
      SELECT 
        c.id,
        c.name,
        c.photo,
        COUNT(v.id) AS total_votes
      FROM candidate c
      LEFT JOIN votes v ON c.id = v.candidate_id
      GROUP BY c.id
      ORDER BY total_votes DESC
    `);

    const total = rows.reduce(
      (sum, r) => sum + Number(r.total_votes),
      0
    );

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      photo: r.photo,
      total_votes: Number(r.total_votes),
      percent:
        total > 0
          ? Math.round((r.total_votes / total) * 100)
          : 0,
    }));
  },
};

module.exports = Vote;
