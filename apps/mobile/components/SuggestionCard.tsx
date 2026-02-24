import { View, Text, TouchableOpacity, ScrollView } from "react-native";

const TYPE_CONFIG: Record<
  string,
  { label: string; color: string; bgColor: string }
> = {
  bug_fix: { label: "Bug Fix", color: "#ef4444", bgColor: "rgba(239,68,68,0.15)" },
  security: { label: "Security", color: "#f59e0b", bgColor: "rgba(245,158,11,0.15)" },
  performance: { label: "Performance", color: "#10b981", bgColor: "rgba(16,185,129,0.15)" },
  refactor: { label: "Refactor", color: "#6366f1", bgColor: "rgba(99,102,241,0.15)" },
  style: { label: "Style", color: "#8b5cf6", bgColor: "rgba(139,92,246,0.15)" },
  modernize: { label: "Modernize", color: "#06b6d4", bgColor: "rgba(6,182,212,0.15)" },
  chaos: { label: "Chaos", color: "#e94560", bgColor: "rgba(233,69,96,0.15)" },
};

interface SuggestionCardProps {
  suggestion: {
    id: string;
    repoFullName: string;
    type: string;
    title: string;
    description: string;
    filePath: string;
    originalCode: string;
    suggestedCode: string;
    confidence: number;
    impact: number;
    difficulty: number;
    prUrl: string | null;
    prNumber: number | null;
  };
  onApply: () => void;
  onDismiss: () => void;
  isApplying: boolean;
}

export function SuggestionCard({
  suggestion,
  onApply,
  onDismiss,
  isApplying,
}: SuggestionCardProps) {
  const typeConfig = TYPE_CONFIG[suggestion.type] || TYPE_CONFIG.refactor;

  return (
    <View className="bg-doom-card rounded-2xl border border-doom-border overflow-hidden">
      {/* Header */}
      <View className="p-4 pb-3">
        {/* Type badge + repo */}
        <View className="flex-row items-center justify-between mb-2">
          <View
            style={{ backgroundColor: typeConfig.bgColor }}
            className="rounded-full px-3 py-1"
          >
            <Text style={{ color: typeConfig.color }} className="text-xs font-bold">
              {typeConfig.label}
            </Text>
          </View>
          <Text className="text-doom-muted text-xs" numberOfLines={1}>
            {suggestion.repoFullName}
          </Text>
        </View>

        {/* Title */}
        <Text className="text-doom-text text-base font-bold mb-1">
          {suggestion.title}
        </Text>

        {/* Description */}
        <Text className="text-doom-muted text-sm leading-5 mb-2">
          {suggestion.description}
        </Text>

        {/* File path */}
        <Text className="text-doom-muted text-xs font-mono">
          {suggestion.filePath}
        </Text>
      </View>

      {/* Code diff */}
      <View className="bg-[#0d1117] mx-3 rounded-lg overflow-hidden mb-3">
        {/* Original code (red) */}
        <View className="border-b border-[#21262d]">
          <View className="flex-row items-center px-3 py-1.5 bg-[#1a0000]">
            <Text className="text-[#f85149] text-xs font-bold">- Original</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Text className="text-[#f85149] text-xs font-mono px-3 py-2 leading-5">
              {suggestion.originalCode}
            </Text>
          </ScrollView>
        </View>

        {/* Suggested code (green) */}
        <View>
          <View className="flex-row items-center px-3 py-1.5 bg-[#001a00]">
            <Text className="text-[#3fb950] text-xs font-bold">+ Suggested</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Text className="text-[#3fb950] text-xs font-mono px-3 py-2 leading-5">
              {suggestion.suggestedCode}
            </Text>
          </ScrollView>
        </View>
      </View>

      {/* Metrics bar */}
      <View className="flex-row items-center justify-between px-4 pb-3">
        <View className="flex-row items-center space-x-3">
          <MetricBadge
            label="Confidence"
            value={`${Math.round(suggestion.confidence * 100)}%`}
          />
          <MetricBadge label="Impact" value={`${suggestion.impact}/5`} />
          <MetricBadge label="Difficulty" value={`${suggestion.difficulty}/5`} />
        </View>
      </View>

      {/* Actions */}
      {suggestion.prUrl ? (
        <View className="px-4 pb-4">
          <View className="bg-[#001a00] rounded-lg py-3 items-center">
            <Text className="text-[#3fb950] font-semibold text-sm">
              PR #{suggestion.prNumber} Created
            </Text>
          </View>
        </View>
      ) : (
        <View className="flex-row px-4 pb-4 space-x-3">
          <TouchableOpacity
            className="flex-1 border border-doom-border rounded-lg py-3 items-center mr-2"
            onPress={onDismiss}
          >
            <Text className="text-doom-muted font-semibold text-sm">Skip</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="flex-1 bg-doom-accent rounded-lg py-3 items-center ml-2"
            onPress={onApply}
            disabled={isApplying}
          >
            <Text className="text-white font-semibold text-sm">
              {isApplying ? "Creating PR..." : "Apply"}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

function MetricBadge({ label, value }: { label: string; value: string }) {
  return (
    <View className="items-center mr-3">
      <Text className="text-doom-text text-xs font-bold">{value}</Text>
      <Text className="text-doom-muted text-[10px]">{label}</Text>
    </View>
  );
}
