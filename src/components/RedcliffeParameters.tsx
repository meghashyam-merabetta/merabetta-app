import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { request } from "../services/customer-api";
import { Button, Card, Icon } from "./ui";
import { colors, s } from "../theme";

export function RedcliffeParameters({ code, name }: { code: string; name: string }) {
  const [groups, setGroups] = useState<{ name: string; parameters: string[] }[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [expanded, setExpanded] = useState<number[]>([]);
  useEffect(() => {
    let active = true; setLoading(true); setError(""); setExpanded([]);
    request<{ data: typeof groups }>(`/redcliffe/packages/${encodeURIComponent(code)}/parameters`)
      .then(({ data }) => { if (active) setGroups(data); })
      .catch(e => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [code, attempt]);
  return <View style={{ gap: 16 }}><Text style={s.title}>Included tests</Text><Text style={s.muted}>{name}</Text>
    {loading && <ActivityIndicator color={colors.purple} />}
    {!!error && <Card><Text style={s.error}>{error}</Text><Button secondary label="Retry test details" onPress={() => setAttempt(value => value + 1)} /></Card>}
    {!loading && !error && groups.map((group, index) => {
      const parameters = group.parameters.filter(parameter => parameter.trim());
      const open = expanded.includes(index);
      return <Card key={`${group.name}-${index}`}>
        {parameters.length ? <Pressable
          accessibilityRole="button"
          accessibilityLabel={group.name}
          accessibilityState={{ expanded: open }}
          onPress={() => setExpanded(current => current.includes(index) ? current.filter(item => item !== index) : [...current, index])}
          style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 }}
        >
          <Text style={[s.heading, { flex: 1 }]}>{group.name}</Text>
          <Icon name={open ? "chevron-up" : "chevron-down"} color={colors.purple} />
        </Pressable> : <Text style={s.heading}>{group.name}</Text>}
        {open && parameters.map((parameter, i) => <Text key={`${parameter}-${i}`} style={s.text}>• {parameter}</Text>)}
      </Card>;
    })}
    {!loading && !error && !groups.length && <Text style={s.muted}>No parameter details are available for this package.</Text>}
  </View>;
}
