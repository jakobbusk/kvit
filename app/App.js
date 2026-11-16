// App.js
// Rodkomponenten: indlæser fonte, sætter navigationen op og pakker appen
// ind i BrugerProvider, så alle skærme kender den indloggede bruger og
// husstanden.
//
// Navigationen har to tilstande: er man ikke logget ind, ser man kun
// log ind-skærmen. Er man logget ind, ser man fanebjælken. Skiftet sker
// automatisk, når Firebase melder ændringen - skærmene navigerer ikke selv.
//
// Et tryk på en påmindelse åbner kvitteringen. Det håndteres også her,
// fordi det kan ske, før nogen skærm er vist (når appen var lukket).

import { useEffect, useRef, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import {
  useFonts,
  IBMPlexSerif_500Medium,
  IBMPlexSerif_600SemiBold,
} from '@expo-google-fonts/ibm-plex-serif';
import {
  IBMPlexSans_400Regular,
  IBMPlexSans_500Medium,
  IBMPlexSans_600SemiBold,
} from '@expo-google-fonts/ibm-plex-sans';

import { BrugerProvider, useBruger } from './context/BrugerContext';
import { KvitteringProvider } from './context/KvitteringContext';
import { fejlTekst } from './services/bruger';
import { opsaetNotifikationer } from './services/paamindelser';
import LogIndScreen from './screens/LogIndScreen';
import ForsideScreen from './screens/ForsideScreen';
import KvitteringerScreen from './screens/KvitteringerScreen';
import TilfoejScreen from './screens/TilfoejScreen';
import FristerScreen from './screens/FristerScreen';
import ProfilScreen from './screens/ProfilScreen';
import KvitteringDetaljeScreen from './screens/KvitteringDetaljeScreen';
import styles from './styles/styles';
import { colors, fonts, type, tracking } from './styles/theme';

// Hold splash-skærmen fremme, indtil fonte og login er klar, så teksten ikke
// "hopper" fra systemfont til IBM Plex, og log ind-skærmen ikke blinker forbi.
SplashScreen.preventAutoHideAsync();

// Skal sættes, før den første notifikation kan nå at komme.
opsaetNotifikationer();

// Gør det muligt at navigere uden for en skærm - her fra et tryk på en notifikation.
const navigationRef = createNavigationContainerRef();

const Stack = createNativeStackNavigator();
const Fane = createBottomTabNavigator();

// Fladt, lyst header uden skygge - adskillelse sker med hairline.
const headerStil = {
  headerStyle: { backgroundColor: colors.page },
  headerShadowVisible: false,
  headerTintColor: colors.ink,
  headerTitleStyle: {
    fontFamily: fonts.display,
    fontSize: type.heading,
    letterSpacing: tracking.heading,
    color: colors.ink,
  },
};

// Ikon til hver fane: udfyldt når fanen er valgt, ellers kun omrids.
const IKONER = {
  Forside: 'home',
  Kvitteringer: 'receipt',
  Tilfoej: 'add-circle',
  Frister: 'time',
  Profil: 'person',
};

function Faner() {
  return (
    <Fane.Navigator
      screenOptions={({ route }) => ({
        ...headerStil,
        tabBarActiveTintColor: colors.mintDark,
        tabBarInactiveTintColor: colors.muted2,
        tabBarStyle: styles.faneBjaelke,
        tabBarLabelStyle: styles.faneLabel,
        tabBarIcon: ({ focused, color, size }) => (
          <Ionicons
            name={focused ? IKONER[route.name] : `${IKONER[route.name]}-outline`}
            size={size}
            color={color}
          />
        ),
      })}
    >
      <Fane.Screen name="Forside" component={ForsideScreen} options={{ title: 'Forside' }} />
      <Fane.Screen
        name="Kvitteringer"
        component={KvitteringerScreen}
        options={{ title: 'Kvitteringer' }}
      />
      <Fane.Screen name="Tilfoej" component={TilfoejScreen} options={{ title: 'Tilføj' }} />
      <Fane.Screen name="Frister" component={FristerScreen} options={{ title: 'Frister' }} />
      <Fane.Screen name="Profil" component={ProfilScreen} options={{ title: 'Profil' }} />
    </Fane.Navigator>
  );
}

// Vælger mellem log ind og fanerne ud fra, om nogen er logget ind.
function Navigation({ navigationKlar }) {
  const { bruger, profil, husstand, indlaest, fejl } = useBruger();

  // Splash-skærmen må først forsvinde, når vi ved, hvem der er logget ind.
  useEffect(() => {
    if (indlaest) SplashScreen.hideAsync();
  }, [indlaest]);

  // Den seneste notifikation, brugeren har trykket på - også den, der
  // startede appen. Først når husstanden er hentet, findes skærmen med
  // kvitteringen, så indtil da venter vi. Hver notifikation åbnes kun én
  // gang, ellers ville den åbne igen efter log ud og log ind.
  const svar = Notifications.useLastNotificationResponse();
  const aabnet = useRef(null);
  const klar = Boolean(bruger && husstand && navigationKlar);

  useEffect(() => {
    if (!svar || !klar || !navigationRef.isReady()) return;
    if (svar.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;

    const notifikationId = svar.notification.request.identifier;
    const kvitteringId = svar.notification.request.content.data?.kvitteringId;
    if (!kvitteringId || aabnet.current === notifikationId) return;

    aabnet.current = notifikationId;
    navigationRef.navigate('KvitteringDetalje', { id: kvitteringId });
  }, [svar, klar]);

  if (!indlaest) return null;

  // Logget ind, men profil og husstand er ikke hentet endnu (eller er ved at
  // blive oprettet). Vises typisk kun et øjeblik lige efter oprettelse.
  if (bruger && (!profil || !husstand)) {
    return (
      <View style={styles.centreret}>
        {fejl ? (
          <Text style={styles.pladsholderTekst}>{fejlTekst(fejl)}</Text>
        ) : (
          <ActivityIndicator color={colors.mintDark} />
        )}
      </View>
    );
  }

  if (!bruger) {
    return (
      <Stack.Navigator
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.page } }}
      >
        <Stack.Screen name="LogInd" component={LogIndScreen} />
      </Stack.Navigator>
    );
  }

  // Logget ind: fanerne nederst, og kvitteringens detaljer og redigering
  // lægger sig ovenpå fanerne med en tilbage-knap. KvitteringProvider ligger
  // her, fordi kvitteringerne hører til husstanden, som først kendes nu.
  return (
    <KvitteringProvider>
      <Stack.Navigator
        screenOptions={{
          ...headerStil,
          headerBackTitle: 'Tilbage',
          contentStyle: { backgroundColor: colors.page },
        }}
      >
        <Stack.Screen name="Faner" component={Faner} options={{ headerShown: false }} />
        <Stack.Screen
          name="KvitteringDetalje"
          component={KvitteringDetaljeScreen}
          options={{ title: 'Kvittering' }}
        />
        <Stack.Screen
          name="RedigerKvittering"
          component={TilfoejScreen}
          options={{ title: 'Ret kvittering' }}
        />
      </Stack.Navigator>
    </KvitteringProvider>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    IBMPlexSerif_500Medium,
    IBMPlexSerif_600SemiBold,
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
  });

  // Navigationen kan først tage imod navigate(), når den er tegnet første gang.
  const [navigationKlar, setNavigationKlar] = useState(false);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <BrugerProvider>
        <NavigationContainer ref={navigationRef} onReady={() => setNavigationKlar(true)}>
          <StatusBar style="dark" />
          <Navigation navigationKlar={navigationKlar} />
        </NavigationContainer>
      </BrugerProvider>
    </SafeAreaProvider>
  );
}
