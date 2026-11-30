export function canNavigateToStep(activeStep,targetStep){
  return targetStep<=activeStep
}

export function continueProductStep(activeStep,stepCount,required,selectionCount){
  if(required&&selectionCount===0)return {type:'invalid'}
  if(activeStep===stepCount-1)return {type:'review'}
  return {type:'advance',nextStep:activeStep+1}
}

export function canOpenProductReview(activeStep,stepCount){
  return activeStep===stepCount-1
}
