import { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { SuggestionCard } from "@/components/SuggestionCard";

export default function FeedScreen() {
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  // Infinite scroll feed
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["feed"],
    queryFn: async ({ pageParam }) => {
      return api.getFeed({ cursor: pageParam, limit: 20 });
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined,
  });

  // Generate new suggestions
  const generateMutation = useMutation({
    mutationFn: () => api.generateSuggestions(),
    onSuccess: (result) => {
      Alert.alert("Generated!", result.message);
      queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
    onError: (err: any) => {
      Alert.alert("Error", err.message || "Failed to generate suggestions");
    },
  });

  // Apply suggestion
  const applyMutation = useMutation({
    mutationFn: (id: string) => api.applySuggestion(id),
    onSuccess: (result, id) => {
      Alert.alert("PR Created!", `View at: ${result.prUrl}`);
      queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
    onError: (err: any) => {
      Alert.alert("Failed", err.message || "Could not create PR");
    },
  });

  // Dismiss suggestion
  const dismissMutation = useMutation({
    mutationFn: (id: string) => api.dismissSuggestion(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
  });

  const suggestions = data?.pages.flatMap((p) => p.suggestions) ?? [];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleApply = (id: string) => {
    Alert.alert(
      "Apply Suggestion",
      "This will create a pull request on your repo. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Create PR", onPress: () => applyMutation.mutate(id) },
      ]
    );
  };

  const handleDismiss = (id: string) => {
    dismissMutation.mutate(id);
  };

  // Empty state
  if (!isLoading && suggestions.length === 0) {
    return (
      <View className="flex-1 bg-doom-bg items-center justify-center px-8">
        <Text className="text-4xl mb-4">🔥</Text>
        <Text className="text-doom-text text-xl font-bold mb-2">
          No suggestions yet
        </Text>
        <Text className="text-doom-muted text-center mb-6">
          Enable some repos and generate your first batch of AI code improvements
        </Text>
        <TouchableOpacity
          className="bg-doom-accent rounded-xl py-3 px-8"
          onPress={() => generateMutation.mutate()}
          disabled={generateMutation.isPending}
        >
          {generateMutation.isPending ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white font-semibold text-base">
              Generate Suggestions
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-doom-bg">
      {/* Header */}
      <View className="pt-14 pb-3 px-5 flex-row items-center justify-between">
        <Text className="text-doom-text text-2xl font-bold">CodeDoom</Text>
        <TouchableOpacity
          className="bg-doom-card rounded-lg py-2 px-4 border border-doom-border"
          onPress={() => generateMutation.mutate()}
          disabled={generateMutation.isPending}
        >
          {generateMutation.isPending ? (
            <ActivityIndicator size="small" color="#e94560" />
          ) : (
            <Text className="text-doom-accent font-semibold text-sm">
              + Generate
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Feed */}
      <FlatList
        data={suggestions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SuggestionCard
            suggestion={item}
            onApply={() => handleApply(item.id)}
            onDismiss={() => handleDismiss(item.id)}
            isApplying={applyMutation.isPending}
          />
        )}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
        ItemSeparatorComponent={() => <View className="h-4" />}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#e94560"
          />
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <View className="py-8">
              <ActivityIndicator color="#e94560" />
            </View>
          ) : null
        }
      />
    </View>
  );
}
