// ============================================================
// ByLian AI – TeamWorkspace Model
// Workspace kolaborasi untuk enterprise plan
// Role: owner, admin, member, viewer
// ============================================================

const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'member', 'viewer'],
      default: 'member',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    // Kredit yang digunakan member ini dari pool
    creditUsed: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const teamWorkspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Nama workspace harus diisi'],
      trim: true,
      maxlength: [100, 'Nama workspace maksimal 100 karakter'],
    },
    description: {
      type: String,
      maxlength: [500, ''],
      default: '',
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: {
      type: [memberSchema],
      default: [],
      validate: {
        validator: (members) => members.length <= 100,
        message: 'Maksimal 100 anggota per workspace',
      },
    },
    plan: {
      type: String,
      enum: ['team', 'enterprise'],
      default: 'team',
    },
    // Pool kredit bersama untuk semua member
    creditPool: {
      type: Number,
      default: 0,
    },
    creditPoolUsed: {
      type: Number,
      default: 0,
    },
    // Stripe customer ID untuk team billing
    stripeCustomerId: {
      type: String,
      default: null,
    },
    stripeSubscriptionId: {
      type: String,
      default: null,
    },
    // Pengaturan workspace
    settings: {
      allowMemberInvite: { type: Boolean, default: false },
      allowPublicPrompts: { type: Boolean, default: true },
      maxMembersAllowed: { type: Number, default: 10 },
      aiModel: { type: String, default: 'gpt-4o-mini' },
    },
    // Avatar workspace
    avatar: {
      type: String,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// ── Indexes ────────────────────────────────────────────────
teamWorkspaceSchema.index({ ownerId: 1 });
teamWorkspaceSchema.index({ 'members.userId': 1 });

// ── Method: Cek apakah user adalah member ─────────────────
teamWorkspaceSchema.methods.isMember = function (userId) {
  return this.members.some((m) => m.userId.toString() === userId.toString());
};

// ── Method: Cek role user ─────────────────────────────────
teamWorkspaceSchema.methods.getMemberRole = function (userId) {
  const member = this.members.find((m) => m.userId.toString() === userId.toString());
  return member ? member.role : null;
};

// ── Method: Cek apakah user punya permission tertentu ─────
teamWorkspaceSchema.methods.hasPermission = function (userId, requiredRole) {
  const roleHierarchy = { owner: 4, admin: 3, member: 2, viewer: 1 };
  const role = this.getMemberRole(userId);
  if (!role) return false;
  return (roleHierarchy[role] || 0) >= (roleHierarchy[requiredRole] || 0);
};

const TeamWorkspace = mongoose.model('TeamWorkspace', teamWorkspaceSchema);
module.exports = TeamWorkspace;
