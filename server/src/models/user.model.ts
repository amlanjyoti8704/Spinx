import mongoose, { Schema, InferSchemaType } from "mongoose";

const developerProfileSchema = new Schema(
  {
    skills: {
      languages: {
        type: [String],
        default: [],
      },
      frameworks: {
        type: [String],
        default: [],
      },
      databases: {
        type: [String],
        default: [],
      },
      tools: {
        type: [String],
        default: [],
      },
    },

    projects: [
      {
        name: {
          type: String,
          default: "",
        },
        domain: {
          type: String,
          default: "",
        },
        description: {
          type: String,
          default: "",
        },
        technologies: {
          type: [String],
          default: [],
        },
      },
    ],

    experience: [
      {
        role: {
          type: String,
          default: "",
        },
        domain: {
          type: String,
          default: "",
        },
        responsibilities: {
          type: [String],
          default: [],
        },
        achievements: {
          type: [String],
          default: [],
        },
      },
    ],

    interests: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
    },

    avatar: {
      type: String,
      default: "",
    },

    resumeUrl: {
      type: String,
      default: "",
    },

    resumePublicId: {
      type: String,
      default: "",
    },

    resumeOriginalName: {
      type: String,
      default: "",
    },

    parsedText: {
      type: String,
      default: "",
    },

    // Existing field retained for backward compatibility
    skills: {
      type: [String],
      default: [],
    },

    // New AI-extracted structured developer profile
    developerProfile: {
      type: developerProfileSchema,
      default: () => ({}),
    },

    headline: {
      type: String,
      default: "",
    },

    bio: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

export type UserDocument = InferSchemaType<typeof userSchema>;

export const User = mongoose.model("User", userSchema);
