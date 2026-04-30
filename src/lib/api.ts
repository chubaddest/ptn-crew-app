const API = {
  async getMovers() {
    try {
      const res = await fetch("/api/movers");
      const data = await res.json();
      if (!Array.isArray(data)) { console.error("getMovers bad response:", data); return []; }
      return data.map((m: any) => ({
        ...m,
        specialties: m.specialties ? m.specialties.split(",").filter(Boolean) : [],
      }));
    } catch (e) { console.error("getMovers error:", e); return []; }
  },

  async createMover(mover: any) {
    try {
      const res = await fetch("/api/movers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mover),
      });
      return res.json();
    } catch (e) { console.error("createMover error:", e); return null; }
  },

  async updateMover(id: number, updates: any) {
    try {
      const res = await fetch("/api/movers/" + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      return res.json();
    } catch (e) { console.error("updateMover error:", e); return null; }
  },

  async deleteMover(id: number) {
    try { await fetch("/api/movers/" + id, { method: "DELETE" }); } catch (e) { console.error("deleteMover error:", e); }
  },

  async getJobs() {
    try {
      const res = await fetch("/api/jobs");
      const data = await res.json();
      if (!Array.isArray(data)) { console.error("getJobs bad response:", data); return []; }
      return data;
    } catch (e) { console.error("getJobs error:", e); return []; }
  },

  async createJob(job: any) {
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(job),
      });
      return res.json();
    } catch (e) { console.error("createJob error:", e); return null; }
  },

  async updateJob(id: number, updates: any) {
    try {
      const res = await fetch("/api/jobs/" + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      return res.json();
    } catch (e) { console.error("updateJob error:", e); return null; }
  },

  async deleteJob(id: number) {
    try { await fetch("/api/jobs/" + id, { method: "DELETE" }); } catch (e) { console.error("deleteJob error:", e); }
  },

  async login(pin: string) {
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      return res.json();
    } catch (e) { console.error("login error:", e); return { authenticated: false }; }
  },
};

export default API;
