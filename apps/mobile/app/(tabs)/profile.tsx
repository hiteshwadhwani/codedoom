import { View, Text, TouchableOpacity, Image, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useAuthStore } from "@/lib/auth-store";

const BADGE_INFO: Record<string, { label: string; emoji: string; description: string }> = {
  FIRST_BLOOD: { label: "First Blood", emoji: "🩸", description: "Applied first suggestion" },
  BUG_SLAYER_1: { label: "Bug Slayer I", emoji: "🐛", description: "Applied 10 bug fixes" },
  BUG_SLAYER_2: { label: "Bug Slayer II", emoji: "🪲", description: "Applied 25 bug fixes" },
  BUG_SLAYER_3: { label: "Bug Slayer III", emoji: "🦟", description: "Applied 50 bug fixes" },
  BUG_SLAYER_4: { label: "Bug Slayer IV", emoji: "🕷️", description: "Applied 100 bug fixes" },
  BUG_SLAYER_5: { label: "Bug Slayer V", emoji: "🦂", description: "Applied 250 bug fixes" },
  WEEK_WARRIOR: { label: "Week Warrior", emoji: "⚔️", description: "7-day streak" },
  MONTHLY_MENACE: { label: "Monthly Menace", emoji: "💀", description: "30-day streak" },
  SPEED_DEMON: { label: "Speed Demon", emoji: "⚡", description: "Applied 10 in 5 minutes" },
  DOOM_VETERAN: { label: "Doom Veteran", emoji: "🎖️", description: "100 total interactions" },
  INFLUENCER: { label: "Influencer", emoji: "📢", description: "Shared 10 suggestions" },
  CHAOS_SURVIVOR: { label: "Chaos Survivor", emoji: "🌪️", description: "Completed chaos level 10" },
};

export default function ProfileScreen() {
  const { user, streak, badges, logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: () => {
          logout();
          router.replace("/login");
        },
      },
    ]);
  };

  if (!user) return null;

  return (
    <ScrollView className="flex-1 bg-doom-bg" contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Header */}
      <View className="pt-14 pb-6 px-5 items-center">
        {user.avatarUrl && (
          <Image
            source={{ uri: user.avatarUrl }}
            className="w-20 h-20 rounded-full mb-3"
          />
        )}
        <Text className="text-doom-text text-xl font-bold">
          {user.displayName || user.username}
        </Text>
        <Text className="text-doom-muted text-sm">@{user.username}</Text>
      </View>

      {/* Streak Card */}
      {streak && (
        <View className="mx-5 mb-6 bg-doom-card rounded-xl p-5 border border-doom-border">
          <View className="flex-row justify-around mb-4">
            <StatItem value={streak.currentStreak} label="Current Streak" highlight />
            <StatItem value={streak.longestStreak} label="Best Streak" />
          </View>
          <View className="h-px bg-doom-border mb-4" />
          <View className="flex-row justify-around">
            <StatItem value={streak.totalApplied} label="Applied" />
            <StatItem value={streak.totalDismissed} label="Dismissed" />
            <StatItem value={streak.totalViewed} label="Viewed" />
          </View>
        </View>
      )}

      {/* Badges */}
      <View className="mx-5 mb-6">
        <Text className="text-doom-text text-lg font-bold mb-3">Badges</Text>
        {badges.length === 0 ? (
          <View className="bg-doom-card rounded-xl p-5 border border-doom-border items-center">
            <Text className="text-doom-muted text-center">
              No badges earned yet.{"\n"}Start applying suggestions!
            </Text>
          </View>
        ) : (
          <View className="flex-row flex-wrap">
            {badges.map((badge: any) => {
              const info = BADGE_INFO[badge.badgeType];
              if (!info) return null;
              return (
                <View
                  key={badge.id}
                  className="bg-doom-card rounded-xl p-3 mr-2 mb-2 border border-doom-border items-center"
                  style={{ width: "30%" }}
                >
                  <Text className="text-2xl mb-1">{info.emoji}</Text>
                  <Text className="text-doom-text text-xs font-semibold text-center">
                    {info.label}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Logout */}
      <View className="mx-5">
        <TouchableOpacity
          className="border border-doom-accent rounded-xl py-3 items-center"
          onPress={handleLogout}
        >
          <Text className="text-doom-accent font-semibold">Log Out</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function StatItem({
  value,
  label,
  highlight,
}: {
  value: number;
  label: string;
  highlight?: boolean;
}) {
  return (
    <View className="items-center">
      <Text
        className={`text-2xl font-bold ${
          highlight ? "text-doom-accent" : "text-doom-text"
        }`}
      >
        {value}
      </Text>
      <Text className="text-doom-muted text-xs mt-1">{label}</Text>
    </View>
  );
}
