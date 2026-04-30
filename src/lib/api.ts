const API = {
  // Movers
  async getMovers(params?: Record<string, string>) {
    const query = params ? "?" + new URLSearchParams(params).toString() : "";
    const res = await fetch("/api/movers" + query);
    const data = await res.json();
    return data.map((m: any) => ({
      ...m,
      specialties: m.specialties ? m.specialties.split(",").filter(Boolean) : [],
    }));
  },

  async createMover(mover: any) {
    const res = await fetch("/api/movers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mover),
    });
    return res.json();
  },

  async updateMover(id: number, updates: any) {
    const res = await fetch(`/api/movers/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    return res.json();
  },

  async deleteMover(id: number) {
    await fetch(`/api/movers/${id}`, { method: "DELETE" });
  },

  // Jobs
  async getJobs(from?: string) {
    const query = from ? "?from=" + from : "";
    const res = await fetch("/api/jobs" + query);
    return res.json();
  },

  async createJob(job: any) {
    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(job),
    });
    return res.json();
  },

  async updateJob(id: number, updates: any) {
    const res = await fetch(`/api/jobs/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    return res.json();
  },

  async deleteJob(id: number) {
    await fetch(`/api/jobs/${id}`, { method: "DELETE" });
  },

  // Auth
  async login(pin: string) {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    return res.json();
  },
};

export default API;
