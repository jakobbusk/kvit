// Midlertidig skærm, der viser hvad der kommer i en senere fase.
// Erstattes skærm for skærm, efterhånden som faserne i PLAN.md bygges.
import { View, Text } from 'react-native';
import common from '../styles/common';
import styles from './PlaceholderScreen.styles';

export default function PlaceholderScreen({ title, phase, description }) {
  return (
    <View style={common.centered}>
      <Text style={common.title}>{title}</Text>
      <Text style={styles.phase}>Kommer i fase {phase}</Text>
      <Text style={[common.body, styles.description]}>{description}</Text>
    </View>
  );
}
