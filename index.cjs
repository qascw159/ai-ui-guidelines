const { components, tokens, styles } = require("./ui.json");

exports.components = components;
exports.tokens = tokens;
exports.styles = styles;
exports.getComponent = id => components.find(component => component.id === id);
