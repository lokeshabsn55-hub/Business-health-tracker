export const byId = (id) => document.getElementById(id);

export const setText = (id, text) => {
  byId(id).textContent = text;
};

// Only for markup built from this app's own text and formatted numbers. Never pass
// what someone typed: it is not escaped.
export const setHtml = (id, html) => {
  byId(id).innerHTML = html;
};
