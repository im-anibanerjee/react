// typescript catches a wrong prop before the code ever runs
function Money({ paise }: { paise: number }) {
  return <span>{paise / 100}</span>;
}

export const ok = <Money paise={90050} />;
export const wrong = <Money paise="900.50" />;
export const missing = <Money />;
