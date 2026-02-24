import { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function ReposScreen() {
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const {
    data,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["repos"],
    queryFn: () => api.getRepos(),
  });

  const syncMutation = useMutation({
    mutationFn: () => api.syncRepos(),
    onSuccess: (result) => {
      Alert.alert("Synced!", `Found ${result.synced} repos`);
      queryClient.invalidateQueries({ queryKey: ["repos"] });
    },
    onError: (err: any) => {
      Alert.alert("Error", err.message || "Failed to sync repos");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ repoId, active }: { repoId: string; active: boolean }) =>
      api.toggleRepo(repoId, active),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["repos"] });
    },
  });

  const repos = data?.repos ?? [];
  const activeCount = repos.filter((r: any) => r.active).length;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  if (isLoading) {
    return (
      <View className="flex-1 bg-doom-bg items-center justify-center">
        <ActivityIndicator size="large" color="#e94560" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-doom-bg">
      {/* Header */}
      <View className="pt-14 pb-3 px-5 flex-row items-center justify-between">
        <View>
          <Text className="text-doom-text text-2xl font-bold">Repos</Text>
          <Text className="text-doom-muted text-sm">
            {activeCount} active for scanning
          </Text>
        </View>
        <TouchableOpacity
          className="bg-doom-card rounded-lg py-2 px-4 border border-doom-border"
          onPress={() => syncMutation.mutate()}
          disabled={syncMutation.isPending}
        >
          {syncMutation.isPending ? (
            <ActivityIndicator size="small" color="#e94560" />
          ) : (
            <Text className="text-doom-accent font-semibold text-sm">
              Sync GitHub
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {repos.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-4xl mb-4">📂</Text>
          <Text className="text-doom-text text-xl font-bold mb-2">
            No repos synced
          </Text>
          <Text className="text-doom-muted text-center mb-6">
            Sync your GitHub repos to start scanning for code improvements
          </Text>
          <TouchableOpacity
            className="bg-doom-accent rounded-xl py-3 px-8"
            onPress={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
          >
            <Text className="text-white font-semibold text-base">
              Sync Repos
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={repos}
          keyExtractor={(item: any) => item.id}
          renderItem={({ item }) => (
            <View className="bg-doom-card rounded-xl p-4 mx-4 mb-3 border border-doom-border">
              <View className="flex-row items-center justify-between">
                <View className="flex-1 mr-3">
                  <Text className="text-doom-text font-semibold text-base">
                    {item.fullName}
                  </Text>
                  <View className="flex-row items-center mt-1 space-x-3">
                    {item.primaryLanguage && (
                      <Text className="text-doom-muted text-xs mr-3">
                        {item.primaryLanguage}
                      </Text>
                    )}
                    {item.starCount > 0 && (
                      <Text className="text-doom-muted text-xs">
                        ★ {item.starCount}
                      </Text>
                    )}
                  </View>
                  {item.description && (
                    <Text
                      className="text-doom-muted text-xs mt-1"
                      numberOfLines={2}
                    >
                      {item.description}
                    </Text>
                  )}
                </View>
                <Switch
                  value={item.active}
                  onValueChange={(active) =>
                    toggleMutation.mutate({ repoId: item.id, active })
                  }
                  trackColor={{ false: "#2a2a3e", true: "#e94560" }}
                  thumbColor="white"
                />
              </View>
              {item.lastScannedAt && (
                <Text className="text-doom-muted text-xs mt-2">
                  Last scanned:{" "}
                  {new Date(item.lastScannedAt).toLocaleDateString()}
                </Text>
              )}
            </View>
          )}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#e94560"
            />
          }
          contentContainerStyle={{ paddingTop: 8, paddingBottom: 100 }}
        />
      )}
    </View>
  );
}
