import { dbSim } from "../db";
import { Notification } from "../../src/types";

export interface UserNotificationPreference {
  userId: string;
  emailEnabled: boolean;
  inAppEnabled: boolean;
  frequency: "instant" | "daily_digest" | "weekly_summary";
}

// Memory-based user preferences with secure fallback
const userPreferences = new Map<string, UserNotificationPreference>();

export class NotificationService {
  /**
   * Dispatches an in-app and/or email notifications based on preference settings.
   */
  static async notify(
    userId: string,
    title: string,
    message: string,
    type: "info" | "success" | "warning" | "error",
    metaLink?: string
  ): Promise<Notification> {
    const preferences = await this.getPreferences(userId);
    
    // Always persist in-app notifications
    const notification = await dbSim.addNotification(title, message, type);
    if (metaLink) {
      notification.link = metaLink;
    }

    // Handle email notification simulation (SMTP Log outputs)
    if (preferences.emailEnabled) {
      console.log(`\n--- [SMTP MAIL SERVER OUTBOUND DISPATCH] ---`);
      console.log(`To: user_${userId}@company.com`);
      console.log(`Subject: [Hanexis Notification] ${title}`);
      console.log(`Body:\nHi User,\n\nYou have received a new alert on Hanexis:\n${message}\n\nReview live: ${metaLink || "http://localhost:3000"}\n------------------------------------------\n`);
    }

    return notification;
  }

  /**
   * Retrieves notification preferences for a specific dashboard identity.
   */
  static async getPreferences(userId: string): Promise<UserNotificationPreference> {
    let pref = userPreferences.get(userId);
    if (!pref) {
      pref = {
        userId,
        emailEnabled: true,
        inAppEnabled: true,
        frequency: "instant"
      };
      userPreferences.set(userId, pref);
    }
    return pref;
  }

  /**
   * Modifies preferences.
   */
  static async updatePreferences(userId: string, updates: Partial<UserNotificationPreference>): Promise<UserNotificationPreference> {
    const current = await this.getPreferences(userId);
    const updated = { ...current, ...updates };
    userPreferences.set(userId, updated);
    return updated;
  }
}
