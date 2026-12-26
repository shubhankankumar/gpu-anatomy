// Language models: GB of weights = billions of parameters × bytes each. SPARE is our own allowance for everything that is not weights.
export const SPARE = 0.2;
export const formats = [['FP16', 2], ['FP8', 1], ['FP4', 0.5]];
export const modelNeeds = (billions, bytes) => ({ weights: billions * bytes, total: billions * bytes * (1 + SPARE) });
