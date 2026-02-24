import { useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { useRouter } from "expo-router";
import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { useAuthStore } from "@/lib/auth-store";

WebBrowser.maybeCompleteAuthSession();

const GITHUB_CLIENT_ID = process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID || "";

const discovery = {
  authorizationEndpoint: "https://github.com/login/oauth/authorize",
  tokenEndpoint: "https://github.com/login/oauth/access_token",
};

export default function LoginScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const login = useAuthStore((s) => s.login);
  const router = useRouter();

  const redirectUri = AuthSession.makeRedirectUri({
    scheme: "codedoom",
  });

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: GITHUB_CLIENT_ID,
      scopes: ["repo", "read:user", "user:email"],
      redirectUri,
    },
    discovery
  );

  const handleLogin = async () => {
    setIsLoading(true);
    try {
      const result = await promptAsync();

      if (result.type === "success" && result.params.code) {
        await login(result.params.code);
        router.replace("/(tabs)/feed");
      } else if (result.type === "error") {
        Alert.alert("Authentication Error", result.error?.message || "Failed to authenticate");
      }
    } catch (err: any) {
      Alert.alert("Error", err.message || "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-doom-bg items-center justify-center px-8">
      {/* Logo / Hero */}
      <View className="items-center mb-12">
        <Text className="text-5xl font-bold text-doom-accent mb-2">
          CodeDoom
        </Text>
        <Text className="text-doom-muted text-center text-lg leading-6">
          AI-powered code improvements{"\n"}served in a doom scroll feed
        </Text>
      </View>

      {/* Features */}
      <View className="w-full mb-12 space-y-4">
        <FeatureRow
          emoji="🔍"
          title="AI scans your repos"
          desc="Find bugs, security issues, and improvements"
        />
        <FeatureRow
          emoji="📱"
          title="Swipe to improve"
          desc="Right to apply, left to skip. Simple."
        />
        <FeatureRow
          emoji="🚀"
          title="One-tap PRs"
          desc="Apply creates a pull request instantly"
        />
      </View>

      {/* Login Button */}
      <TouchableOpacity
        className="w-full bg-white rounded-xl py-4 px-6 flex-row items-center justify-center"
        onPress={handleLogin}
        disabled={isLoading || !request}
        activeOpacity={0.8}
      >
        {isLoading ? (
          <ActivityIndicator color="#0a0a0a" />
        ) : (
          <>
            <Text className="text-black font-semibold text-lg ml-2">
              Sign in with GitHub
            </Text>
          </>
        )}
      </TouchableOpacity>

      <Text className="text-doom-muted text-xs text-center mt-4">
        We need repo access to create pull requests.{"\n"}
        Your code never leaves GitHub's servers.
      </Text>
    </View>
  );
}

function FeatureRow({
  emoji,
  title,
  desc,
}: {
  emoji: string;
  title: string;
  desc: string;
}) {
  return (
    <View className="flex-row items-start mb-4">
      <Text className="text-2xl mr-3">{emoji}</Text>
      <View className="flex-1">
        <Text className="text-doom-text font-semibold text-base">{title}</Text>
        <Text className="text-doom-muted text-sm">{desc}</Text>
      </View>
    </View>
  );
}
