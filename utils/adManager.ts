import Constants from 'expo-constants';

const REWARDED_ID = 'ca-app-pub-2998281942732349/5404561106';
const INTERSTITIAL_ID = 'ca-app-pub-2998281942732349/2806317923';

export const isExpoGo = Constants.appOwnership === 'expo';

type AdState = 'idle' | 'loading' | 'ready' | 'showing';

let RewardedAdClass: any = null;
let InterstitialAdClass: any = null;
let RewardedAdEventType: any = null;
let AdEventType: any = null;
let TestIds: any = null;

let rewardedAd: any = null;
let interstitialAd: any = null;
let rewardedState: AdState = 'idle';
let interstitialState: AdState = 'idle';

async function loadModule() {
  if (RewardedAdClass) return true;
  try {
    const mod = await import('react-native-google-mobile-ads');
    RewardedAdClass = mod.RewardedAd;
    InterstitialAdClass = mod.InterstitialAd;
    RewardedAdEventType = mod.RewardedAdEventType;
    AdEventType = mod.AdEventType;
    TestIds = mod.TestIds;
    return true;
  } catch {
    return false;
  }
}

function preloadRewarded() {
  if (isExpoGo || !RewardedAdClass || rewardedState !== 'idle') return;
  rewardedState = 'loading';
  const adUnitId = __DEV__ ? TestIds.REWARDED : REWARDED_ID;
  rewardedAd = RewardedAdClass.createForAdRequest(adUnitId);
  rewardedAd.addAdEventListener(RewardedAdEventType.LOADED, () => {
    rewardedState = 'ready';
  });
  rewardedAd.addAdEventListener('error', () => {
    rewardedState = 'idle';
    setTimeout(preloadRewarded, 30000);
  });
  rewardedAd.load();
}

function preloadInterstitial() {
  if (isExpoGo || !InterstitialAdClass || interstitialState !== 'idle') return;
  interstitialState = 'loading';
  const adUnitId = __DEV__ ? TestIds.INTERSTITIAL : INTERSTITIAL_ID;
  interstitialAd = InterstitialAdClass.createForAdRequest(adUnitId);
  interstitialAd.addAdEventListener(AdEventType.LOADED, () => {
    interstitialState = 'ready';
  });
  interstitialAd.addAdEventListener(AdEventType.ERROR, () => {
    interstitialState = 'idle';
    setTimeout(preloadInterstitial, 30000);
  });
  interstitialAd.load();
}

/** Call once at app startup */
export async function initAds() {
  if (isExpoGo) return;
  const ok = await loadModule();
  if (!ok) return;
  preloadRewarded();
  preloadInterstitial();
}

/** Show rewarded ad. Returns true if reward earned. */
export function showRewarded(): Promise<boolean> {
  if (isExpoGo) return Promise.resolve(true);
  if (rewardedState !== 'ready' || !rewardedAd) return Promise.resolve(true); // not loaded yet, don't block

  return new Promise((resolve) => {
    rewardedState = 'showing';

    rewardedAd.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
      rewardedState = 'idle';
      preloadRewarded(); // start loading next one
      resolve(true);
    });

    rewardedAd.addAdEventListener('closed', () => {
      rewardedState = 'idle';
      preloadRewarded();
      resolve(false);
    });

    rewardedAd.addAdEventListener('error', () => {
      rewardedState = 'idle';
      preloadRewarded();
      resolve(false);
    });

    rewardedAd.show();
  });
}

/** Show interstitial ad. Resolves when closed or on error. */
export function showInterstitial(): Promise<void> {
  if (isExpoGo) return Promise.resolve();
  if (interstitialState !== 'ready' || !interstitialAd) return Promise.resolve();

  return new Promise((resolve) => {
    interstitialState = 'showing';

    interstitialAd.addAdEventListener(AdEventType.CLOSED, () => {
      interstitialState = 'idle';
      preloadInterstitial(); // start loading next one
      resolve();
    });

    interstitialAd.addAdEventListener(AdEventType.ERROR, () => {
      interstitialState = 'idle';
      preloadInterstitial();
      resolve();
    });

    interstitialAd.show();

    // Safety timeout
    setTimeout(() => {
      if (interstitialState === 'showing') {
        interstitialState = 'idle';
        preloadInterstitial();
        resolve();
      }
    }, 8000);
  });
}
