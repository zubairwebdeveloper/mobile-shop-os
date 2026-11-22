export const redirect=(u)=>{throw new Error("REDIRECT:"+u)}; export const notFound=()=>{throw new Error("NOTFOUND")};

export const unstable_rethrow = () => {};
