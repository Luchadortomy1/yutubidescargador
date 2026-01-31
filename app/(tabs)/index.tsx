import { useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";

export default function HomeScreen() {
  const [url, setUrl] = useState("");
  const [format, setFormat] = useState<"mp3" | "mp4">("mp4");
  const [quality, setQuality] = useState<"high" | "medium" | "low">("high");

  const qualityOptions = useMemo(() => {
    if (format === "mp4") {
      return [
        { key: "high" as const, label: "1080p" },
        { key: "medium" as const, label: "720p" },
        { key: "low" as const, label: "480p" },
      ];
    }
    return [
      { key: "high" as const, label: "320 kbps" },
      { key: "medium" as const, label: "192 kbps" },
      { key: "low" as const, label: "128 kbps" },
    ];
  }, [format]);
  const [isLoading, setIsLoading] = useState(false);

  const isValid = useMemo(() => url.trim().startsWith("http"), [url]);

  const handleSubmit = async () => {
    if (!isValid) {
      Alert.alert("Falta el enlace", "Pega un enlace válido de YouTube.");
      return;
    }

    if (Platform.OS !== "web") {
      Alert.alert(
        "Usa la versión web",
        "La descarga directa se habilita en el navegador.",
      );
      return;
    }

    try {
      setIsLoading(true);
      const resp = await fetch("http://localhost:4000/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, format, quality }),
      });

      if (!resp.ok) {
        throw new Error("No se pudo iniciar la descarga");
      }

      const blob = await resp.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = getFilename(resp.headers.get("content-disposition"), format);
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error(err);
      Alert.alert(
        "Error",
        "No se pudo descargar. Verifica que el servidor esté activo.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ThemedView style={styles.screen}>
      <View style={styles.shell}>
        <View style={styles.header}>
          <ThemedText type="title" style={styles.title}>
            Descarga lo q caiga
          </ThemedText>
          <ThemedText style={styles.subtitle}>
            Sin anuncios. Pega tu enlace, elige formato y baja el archivo.
          </ThemedText>
        </View>

        <View style={styles.card}>
          <ThemedText type="defaultSemiBold" style={styles.label}>
            Enlace de YouTube
          </ThemedText>
          <TextInput
            value={url}
            onChangeText={setUrl}
            placeholder="https://www.youtube.com/watch?v=..."
            placeholderTextColor="#9ca3af"
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <ThemedText type="defaultSemiBold" style={styles.sectionLabel}>
            Formato
          </ThemedText>
          <View style={styles.row}>
            <OptionChip
              label="MP4 (video)"
              active={format === "mp4"}
              onPress={() => setFormat("mp4")}
            />
            <OptionChip
              label="MP3 (audio)"
              active={format === "mp3"}
              onPress={() => setFormat("mp3")}
            />
          </View>

          <ThemedText type="defaultSemiBold" style={styles.sectionLabel}>
            Calidad
          </ThemedText>
          <View style={styles.row}>
            {qualityOptions.map((q) => (
              <OptionChip
                key={q.key}
                label={q.label}
                active={quality === q.key}
                onPress={() => setQuality(q.key)}
              />
            ))}
          </View>

          <Pressable
            style={[
              styles.button,
              (!isValid || isLoading) && styles.buttonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={!isValid || isLoading}
          >
            <ThemedText style={styles.buttonText}>
              {isLoading ? "Preparando..." : "Pedir descarga"}
            </ThemedText>
          </Pressable>
        </View>

      </View>
    </ThemedView>
  );
}

function getFilename(contentDisposition: string | null, format: "mp3" | "mp4") {
  if (contentDisposition) {
    const match = contentDisposition.match(/filename="?([^";]+)"?/i);
    if (match?.[1]) return match[1];
  }
  return `video.${format}`;
}

function OptionChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
    >
      <ThemedText style={[styles.chipText, active && styles.chipTextActive]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f3f4f6",
    paddingVertical: 32,
  },
  shell: {
    width: "100%",
    maxWidth: 960,
    alignSelf: "center",
    paddingHorizontal: 24,
    gap: 18,
  },
  header: {
    gap: 6,
  },
  title: {
    color: '#0f172a',
  },
  subtitle: {
    color: '#1f2937',
  },
  card: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  input: {
    borderWidth: 1,
    borderColor: "#d0d0d0",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#fff",
  },
  sectionLabel: {
    marginTop: 6,
    color: '#111827',
  },
  label: {
    color: '#111827',
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#d0d0d0",
    backgroundColor: "#fff",
  },
  chipActive: {
    borderColor: "#111827",
    backgroundColor: "#e0e7ff",
  },
  chipText: {
    color: '#111827',
  },
  chipTextActive: {
    fontWeight: "600",
    color: '#111827',
  },
  button: {
    marginTop: 4,
    alignSelf: "flex-start",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: "#111827",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
  note: {
    fontSize: 12,
    color: '#111827',
    paddingHorizontal: 4,
  },
});
