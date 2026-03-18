# PopIt — Estructura del Proyecto

## Stack
- **Expo SDK 52** (React Native 0.76)
- **Expo Router v4** (file-based routing)
- **Zustand** (estado global + AsyncStorage)
- **React Native Reanimated 3** (animaciones)
- **React Native SVG** (iconos Bristol + gráficos)
- **Lucide React Native** (iconografía UI)
- **date-fns** (manipulación de fechas)

## Árbol de archivos

```
PopIt/
├── app/
│   ├── _layout.tsx              ← Root layout (GestureHandler, StatusBar, carga de datos)
│   ├── log.tsx                  ← Modal de registro (pantalla completa)
│   └── (tabs)/
│       ├── _layout.tsx          ← Tab bar (Hoy / Historial / Análisis)
│       ├── index.tsx            ← Dashboard principal
│       ├── calendar.tsx         ← Calendario mensual
│       └── insights.tsx         ← Gráficos y análisis
│
├── components/
│   ├── dashboard/
│   │   ├── HealthScoreRing.tsx  ← Anillo animado con puntuación 0–100
│   │   ├── WeekRings.tsx        ← 7 anillos de progreso semanal
│   │   └── RecentTimeline.tsx   ← Timeline de registros del día
│   └── log/
│       ├── BristolSelector.tsx  ← Scroll horizontal con 7 tipos (SVG geométrico)
│       ├── ColorPicker.tsx      ← Grid de swatches de color
│       ├── EffortSelector.tsx   ← 5 dots de esfuerzo/dolor
│       └── QuantitySelector.tsx ← 3 cards: Poco / Normal / Mucho
│
├── constants/
│   ├── colors.ts                ← Design tokens completos (paleta terracota/salvia)
│   └── bristol.ts               ← Escala Bristol + colores + opciones UI
│
├── store/
│   └── logsStore.ts             ← Zustand store + AsyncStorage + getHealthScore()
│
└── types/
    └── index.ts                 ← LogEntry, BristolType, StoolColor, etc.
```

## Flujo de datos

```
AsyncStorage ──► logsStore (Zustand) ──► Screens
                                    ├─► Dashboard (score, timeline, week rings)
                                    ├─► Calendar  (dots por día)
                                    └─► Insights  (gráficos, distribución)
```

## Paleta de colores

| Token           | Hex       | Uso                          |
|-----------------|-----------|------------------------------|
| background      | #FAF8F5   | Fondo general                |
| surface         | #F2EDE7   | Tarjetas secundarias         |
| surfaceElevated | #FFFFFF   | Tarjetas principales         |
| primary         | #C4785A   | Terracota (CTA, FAB)         |
| healthy         | #7A9E7E   | Bristol 3–4 (verde salvia)   |
| caution         | #D4A96A   | Bristol 2 & 5 (ámbar)        |
| warning         | #C4785A   | Bristol 1, 6, 7 (terracota)  |
| accent          | #E8957A   | Coral suave (flamita streak) |

## Primeros pasos

```bash
cd PopIt
npm install
npx expo start
```
