// Pre-commit lint, run by .husky/pre-commit. Checks only the staged files, with the
// same rules and scope as `npm run lint` (which CI runs on every push).
//
// linebreak-style is off here because a file saved on Windows can still be CRLF on
// disk, and git commits it as LF anyway (.gitattributes: eol=lf). `npm run lint`
// (and CI) still enforce the rule on the checked-out files.
export default {
  '*.{js,mjs,json}': 'eslint --rule "linebreak-style: off"',
  'eds/{blocks/**,styles}/*.css': 'stylelint --allow-empty-input',
};
