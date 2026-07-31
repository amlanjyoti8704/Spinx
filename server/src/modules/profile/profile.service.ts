import { Profile } from "../../models/profile.model.js";
import { UpdateProfileInput } from "./profile.validation.js";

export class ProfileService {
  async getMyProfile(userId: string) {
    return Profile.findOne({ userId });
  }

  async updateMyProfile(userId: string, data: UpdateProfileInput) {
    return Profile.findOneAndUpdate(
      { userId },
      {
        $set: data,
        $setOnInsert: { userId },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );
  }
}

export const profileService = new ProfileService();