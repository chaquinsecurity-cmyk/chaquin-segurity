export type DemoSignal = {
  offer: RTCSessionDescriptionInit | null;
  answer: RTCSessionDescriptionInit | null;
  phoneIce: RTCIceCandidateInit[];
  viewerIce: RTCIceCandidateInit[];
};

const empty = (): DemoSignal => ({
  offer: null,
  answer: null,
  phoneIce: [],
  viewerIce: [],
});

const g = globalThis as typeof globalThis & {
  __chaquinPhoneSignal?: DemoSignal;
};

function room() {
  if (!g.__chaquinPhoneSignal) g.__chaquinPhoneSignal = empty();
  return g.__chaquinPhoneSignal;
}

export function readDemoSignal(): DemoSignal {
  const current = room();
  return {
    offer: current.offer,
    answer: current.answer,
    phoneIce: [...current.phoneIce],
    viewerIce: [...current.viewerIce],
  };
}

export function resetDemoSignal() {
  g.__chaquinPhoneSignal = empty();
  return readDemoSignal();
}

export function writeDemoOffer(offer: RTCSessionDescriptionInit) {
  const current = room();
  current.offer = offer;
  current.answer = null;
  current.phoneIce = [];
  current.viewerIce = [];
}

export function writeDemoAnswer(answer: RTCSessionDescriptionInit) {
  room().answer = answer;
}

export function pushDemoIce(
  from: "phone" | "viewer",
  candidate: RTCIceCandidateInit,
) {
  const current = room();
  if (from === "phone") current.phoneIce.push(candidate);
  else current.viewerIce.push(candidate);
}
