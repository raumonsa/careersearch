const getURL = (baseUrl) => {
  const hostnameParts = baseUrl.split('.')
  let url = 'https://'
  if (hostnameParts.length === 1) {
    url += `${hostnameParts[0]}.syscode.cloud`
  } else if (hostnameParts.length > 2) {
    url += `${hostnameParts[0]}.${hostnameParts.slice(1).join('.')}`
  }

  return url
}
export {
  getURL
}
