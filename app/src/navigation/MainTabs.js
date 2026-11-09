// Fanebjælken: Forside · Kvitteringer · Tilføj · Frister · Profil.
// Skærmene er midlertidige pladsholdere, som erstattes fase for fase (se PLAN.md).
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/HomeScreen';
import ReceiptsScreen from '../screens/ReceiptsScreen';
import AddReceiptScreen from '../screens/AddReceiptScreen';
import DeadlinesScreen from '../screens/DeadlinesScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { colors } from '../styles/theme';

const Tab = createBottomTabNavigator();

export default function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        headerTitleStyle: { color: colors.text },
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Forside' }} />
      <Tab.Screen name="Receipts" component={ReceiptsScreen} options={{ title: 'Kvitteringer' }} />
      <Tab.Screen name="AddReceipt" component={AddReceiptScreen} options={{ title: 'Tilføj' }} />
      <Tab.Screen name="Deadlines" component={DeadlinesScreen} options={{ title: 'Frister' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profil' }} />
    </Tab.Navigator>
  );
}
