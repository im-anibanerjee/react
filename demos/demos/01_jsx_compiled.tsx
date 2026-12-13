// one line of jsx; tsc turns it into plain javascript (look at out/01_jsx_compiled.js)
const name = "Ravi";
export const heading = <h1 className="title">Hello, {name}</h1>;
console.log(heading.type, heading.props);
