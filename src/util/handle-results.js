function handleResults (results) {
  const errors = results.filter(result => result.status === 'rejected')
    .map(result => result.reason)

  if (errors.length) {
    // Aggregate all errors into one
    // eslint-disable-next-line no-undef
    throw new AggregateError(errors)
  }

  return results.map(result => result.value)
}

export default handleResults
