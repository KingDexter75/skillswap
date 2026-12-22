// Identifiant du compte connecté. Renseigné par AppData avant chaque rendu qui en dépend.
export let ME = '';

export const setMe = (id: string) => {
  ME = id;
};
