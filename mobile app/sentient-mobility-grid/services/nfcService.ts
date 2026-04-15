import NfcManager, { Ndef, NfcTech } from 'react-native-nfc-manager';

let initialized = false;

export const initNfc = async () => {
  if (initialized) return true;

  try {
    await NfcManager.start();
    initialized = true;
    return true;
  } catch {
    return false;
  }
};

export const scanZoneIdFromNfc = async () => {
  try {
    const supported = await NfcManager.isSupported();
    if (!supported) return null;

    await NfcManager.requestTechnology(NfcTech.Ndef, {
      alertMessage: 'Tap an infrastructure NFC tag to load zone intelligence',
    });

    const tag = await NfcManager.getTag();
    const ndefMessage = tag?.ndefMessage;
    const firstRecord = ndefMessage?.[0];
    if (!firstRecord?.payload) return null;

    const text = Ndef.text.decodePayload(new Uint8Array(firstRecord.payload));
    return text || null;
  } catch {
    return null;
  } finally {
    NfcManager.cancelTechnologyRequest().catch(() => undefined);
  }
};
