import mongoose from "mongoose";

export interface User { id: string; name: string; email: string; role: string; passwordHash: string }
export interface UserStore {
  create(name: string, email: string, passwordHash: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  setRefresh(id: string, hash: string | null): Promise<void>;
  swapRefresh(id: string, oldHash: string, newHash: string): Promise<boolean>;
}

const Model = mongoose.model("User", new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  refreshHash: { type: String, default: null },
}, { timestamps: true }));

const toUser = (d: any): User | null =>
  d && { id: String(d._id), name: d.name, email: d.email, role: d.role, passwordHash: d.passwordHash };

export const mongoStore: UserStore = {
  async create(name, email, passwordHash) {
    try { return toUser(await Model.create({ name, email, passwordHash })); }
    catch (e: any) { if (e.code === 11000) return null; throw e; }
  },
  findByEmail: async (email) => toUser(await Model.findOne({ email })),
  findById: async (id) => toUser(await Model.findById(id)),
  async setRefresh(id, hash) { await Model.updateOne({ _id: id }, { refreshHash: hash }); },
  async swapRefresh(id, oldHash, newHash) {
    const r = await Model.updateOne({ _id: id, refreshHash: oldHash }, { refreshHash: newHash });
    return r.modifiedCount === 1;
  },
};
