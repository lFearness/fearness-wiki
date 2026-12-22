import {Component, Fragment} from 'react';
export default class ExperienceBoundary extends Component {
 state={error:false,retryKey:0};
 static getDerivedStateFromError(){return {error:true}}
 componentDidCatch(error){console.warn('Fearness: componente indisponível',error);window.dispatchEvent(new Event('fearness:startup-error'))}
 retry=()=>this.setState(state=>({error:false,retryKey:state.retryKey+1}));
 render(){return this.state.error?<div className="experience-fallback" role="alert"><p>Não foi possível apresentar esta área.</p><button type="button" onClick={this.retry}>Tentar novamente</button></div>:<Fragment key={this.state.retryKey}>{this.props.children}</Fragment>}
}
