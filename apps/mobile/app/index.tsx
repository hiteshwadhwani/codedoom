import { useEffect } from "react";
import { Redirect } from "expo-router";
import { View, Text, ActivityIndicator } from "react-native";
import { useAuthStore } from "@/lib/auth-store";

export default function Index() {
  const { isLoading, isAuthenticated } = useAuthStore();

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-doom-bg">
        <Text className="text-doom-accent text-3xl font-bold mb-4">
          CodeDoom
        </Text>
        <ActivityIndicator size="large" color="#e94560" />
      </View>
    );
  }

  if (isAuthenticated) {
    return <Redirect href="/(tabs)/feed" />;
  }

  return <Redirect href="/login" />;
}
