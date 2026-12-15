import { ResponsiveText as Text } from './ResponsiveText';
import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from 'react-native';
import { loadLabParameters, labParameterCount } from "../services/lab-parameters";
import { Button, Card, Icon } from "./ui";
import { colors, s } from "../theme";

export function RedcliffeParameters({ code, name, labId = 'redcliffe', mode = "parameters", onCount }: { code: string; name: string; labId?: string; mode?: "parameters" | "tests"; onCount?: (count: number) => void }) {
  const [groups, setGroups] = useState<{ name: string; parameters: string[] }[]>([]);
  const [count, setCount] = useState<number | null>(null);
  const [masterParameters, setMasterParameters] = useState('');
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(""); setGroups([]); setCount(null); setMasterParameters('');
    loadLabParameters(code, labId)
      .then(({ data, parameter, details }) => {
        if (active) {
          setGroups(data);
          setMasterParameters(details?.parameterNames || '');
          const total = labParameterCount({ data, parameter });
          setCount(total);
          onCount?.(total);
        }
      })
      .catch(e => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [code, labId, attempt, onCount]);
  const parameters = (mode === "tests" ? groups.map(group => group.name) : groups.flatMap(group => group.parameters)).filter(value => value.trim());
  return <View style={{ gap: 16 }}>
    {mode === "parameters" && <Text style={s.heading}>{name}</Text>}
    {loading && <ActivityIndicator color={colors.purple} />}
    {!!error && <Card><Text style={s.error}>{error}</Text><Button secondary label={mode === "tests" ? "Retry included tests" : "Retry parameters"} onPress={() => setAttempt(value => value + 1)} /></Card>}
    {!loading && !error && !!masterParameters && <View style={{ gap: 10 }}><Text style={s.muted}>{count ? `${count} parameters` : 'Included parameters'}</Text><Text style={s.text}>{masterParameters}</Text></View>}
    {!loading && !error && !masterParameters && parameters.length > 0 && <View style={{ gap: 10 }}>
      <Text style={s.muted}>{mode === "tests" ? `${parameters.length} tests included` : `${count ?? parameters.length} ${(count ?? parameters.length) === 1 ? 'parameter' : 'parameters'}`}</Text>
      {parameters.map((parameter, index) => <View key={`${parameter}-${index}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, backgroundColor: colors.lavenderLight, borderWidth: 1, borderColor: colors.line }}>
        {mode === "tests" ? <Icon name="flask-outline" size={20} color={colors.purple} /> : <Text style={{ color: colors.purple, fontWeight: '700', minWidth: 24 }}>{index + 1}</Text>}
        <Text style={[s.text, { flex: 1 }]}>{parameter}</Text>
      </View>)}
    </View>}
    {!loading && !error && !masterParameters && !parameters.length && <Text style={s.muted}>{mode === "tests" ? "Included tests are not available yet." : "No parameter details are available for this test."}</Text>}
  </View>;
}
