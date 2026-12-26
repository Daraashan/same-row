/* Which Firebase project holds the accounts. These values are public by design: the rules in firestore.rules keep diaries private.
   While key and project are empty, the app works without login. */
const FB={key:'AIzaSyD0mVNcjN99yDmAoPidRa8pDRycpbskULc',project:'same-row',web:'1057722672420-np2eaakqkievuhn2m27urpmpg9r0ibof.apps.googleusercontent.com',
  auth:'https://identitytoolkit.googleapis.com/v1/accounts:',
  token:'https://securetoken.googleapis.com/v1/token',
  store:'https://firestore.googleapis.com/v1/projects/'};
