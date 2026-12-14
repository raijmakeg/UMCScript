import React, { useState } from 'react';
import { Copy, Check, Download, FileText, Settings, ShieldCheck, RefreshCw, Terminal } from 'lucide-react';

type ServiceType = 'onefixed' | 'cnoip' | 'both';

export default function App() {
  const [service, setService] = useState<ServiceType>('onefixed');
  const [oneFixedLimit, setOneFixedLimit] = useState<number>(50);
  const [cnoipLimit, setCnoipLimit] = useState<number>(50);
  const [vpnId, setVpnId] = useState<string>('98900000000000');
  const [pwOrg, setPwOrg] = useState<string>('0000');
  
  const [copiedMain, setCopiedMain] = useState<boolean>(false);
  const [copiedSbc, setCopiedSbc] = useState<boolean>(false);

  // Update defaults when service type changes
  const handleServiceChange = (newService: ServiceType) => {
    setService(newService);
    if (newService === 'onefixed') {
      setOneFixedLimit(50);
    } else if (newService === 'cnoip') {
      setCnoipLimit(50);
    } else if (newService === 'both') {
      setOneFixedLimit(60);
      setCnoipLimit(70);
    }
  };

  // Generate main configuration script
  const generateMainScript = () => {
    if (service === 'onefixed') {
      return `#VoF part1
configure voip
proxy-set 1
keepalive-fail-resp "403,500,503"
proxy-load-balancing-method round-robin
proxy-ip 0
proxy-address "62.140.155.228"
activate
exit
proxy-ip 1
proxy-address "62.140.155.168"
transport-type udp
activate
exit
exit
sbc cac-profile 1
    cac-rule 0
    limit ${oneFixedLimit}
exit
exit
message message-manipulations 56
    manipulation-name "4.10 CAC response"
    manipulation-set-id 4
    message-type "Invite.Response.480"
    condition "Header.Reason contains 'ADMISSION'"
    action-subject "Header.Request-URI.MethodType"
    action-type modify
    action-value "'503'"
    activate
   exit
exit
write`;
    } else if (service === 'cnoip') {
      return `#CNOIP part1
configure voip
proxy-set 2
keepalive-fail-resp "403,500,503"
proxy-load-balancing-method round-robin
proxy-ip 0
proxy-address "62.140.155.231"
activate
exit
proxy-ip 1
proxy-address "62.140.155.167"
transport-type udp
activate
exit
exit
sbc cac-profile 2
    cac-rule 0
    limit ${cnoipLimit}
exit
exit
message message-manipulations 56
    manipulation-name "4.10 CAC response"
    manipulation-set-id 4
    message-type "Invite.Response.480"
    condition "Header.Reason contains 'ADMISSION'"
    action-subject "Header.Request-URI.MethodType"
    action-type modify
    action-value "'503'"
    activate
   exit
exit
write`;
    } else {
      return `#VOF en CNOIP
configure voip
proxy-set 1
keepalive-fail-resp "403,500,503"
proxy-load-balancing-method round-robin
proxy-ip 0
proxy-address "62.140.155.228"
activate
exit
proxy-ip 1
proxy-address "62.140.155.168"
transport-type udp
activate
exit
exit
proxy-set 2
keepalive-fail-resp "403,500,503"
proxy-load-balancing-method round-robin
proxy-ip 0
proxy-address "62.140.155.231"
activate
exit
proxy-ip 1
proxy-address "62.140.155.167"
transport-type udp
activate
exit
exit
sbc cac-profile 1
    cac-rule 0
    limit ${oneFixedLimit}
exit
exit
sbc cac-profile 2
    cac-rule 0
    limit ${cnoipLimit}
exit
exit
message message-manipulations 56
    manipulation-name "4.10 CAC response"
    manipulation-set-id 4
    message-type "Invite.Response.480"
    condition "Header.Reason contains 'ADMISSION'"
    action-subject "Header.Request-URI.MethodType"
    action-type modify
    action-value "'503'"
    activate
   exit
exit
write`;
    }
  };

  // Generate SBC config script
  const generateSbcScript = () => {
    const activeVpnId = vpnId.trim() || '98900000000000';
    const activePwOrg = pwOrg.trim() || '0000';

    const oneFixedSbc = `UPDATE                                                                            
sessionAgent 
'VPN${activeVpnId}-sa1'                            
  -> realmID             'vov-v-access-t-e2'                                    
     maxNumSessions      0`;

    const cnoipSbc = `UPDATE                                                                            
sessionAgent 
'CN${activePwOrg}-link1'                            
  -> realmID             'cn-access-2'                                    
     maxNumSessions      0`;

    if (service === 'onefixed') {
      return oneFixedSbc;
    } else if (service === 'cnoip') {
      return cnoipSbc;
    } else {
      return `${oneFixedSbc}\n\n${cnoipSbc}`;
    }
  };

  const mainScript = generateMainScript();
  const sbcScript = generateSbcScript();

  const handleCopyMain = async () => {
    try {
      await navigator.clipboard.writeText(mainScript);
      setCopiedMain(true);
      setTimeout(() => setCopiedMain(false), 2500);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const handleCopySbc = async () => {
    try {
      await navigator.clipboard.writeText(sbcScript);
      setCopiedSbc(true);
      setTimeout(() => setCopiedSbc(false), 2500);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const handleDownloadMain = () => {
    const filename = service === 'onefixed' ? 'OneFixed_Script.txt' : service === 'cnoip' ? 'CNOIP_Script.txt' : 'VOF_en_CNOIP_Script.txt';
    const element = document.createElement('a');
    const file = new Blob([mainScript], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleDownloadSbc = () => {
    const filename = service === 'onefixed' ? 'OneFixed_SBC_Config.txt' : service === 'cnoip' ? 'CNOIP_SBC_Config.txt' : 'VOF_en_CNOIP_SBC_Config.txt';
    const element = document.createElement('a');
    const file = new Blob([sbcScript], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col font-sans text-neutral-900">
      {/* Vodafone Red Header */}
      <header className="bg-[#E60000] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-white text-[#E60000] p-2 rounded-lg font-black text-xl tracking-tighter flex items-center justify-center w-10 h-10 shadow">
              vf
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Vodafone SIP Script Generator</h1>
              <p className="text-xs text-red-100 opacity-90">OneFixed & CNOIP Gateway Configuration Tool</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center space-x-2 text-xs bg-red-700 px-3 py-1.5 rounded-full font-medium">
            <ShieldCheck className="w-4 h-4 text-red-200" />
            <span>AudioCodes SBC Configurator</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Configuration Panel (Left) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-6 space-y-6">
              <div className="flex items-center space-x-2 border-b border-neutral-100 pb-4">
                <Settings className="w-5 h-5 text-[#E60000]" />
                <h2 className="text-lg font-semibold text-neutral-800">Dienst Selectie</h2>
              </div>

              {/* Service Selection */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-neutral-700">
                  Selecteer Dienst(en)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleServiceChange('onefixed')}
                    className={`py-3 px-2 text-xs font-semibold rounded-lg border transition-all flex flex-col items-center justify-center gap-1 ${
                      service === 'onefixed'
                        ? 'bg-[#E60000] text-white border-[#E60000] shadow-sm'
                        : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    <span>OneFixed</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleServiceChange('cnoip')}
                    className={`py-3 px-2 text-xs font-semibold rounded-lg border transition-all flex flex-col items-center justify-center gap-1 ${
                      service === 'cnoip'
                        ? 'bg-[#E60000] text-white border-[#E60000] shadow-sm'
                        : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    <span>CNOIP</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleServiceChange('both')}
                    className={`py-3 px-2 text-xs font-semibold rounded-lg border transition-all flex flex-col items-center justify-center gap-1 ${
                      service === 'both'
                        ? 'bg-[#E60000] text-white border-[#E60000] shadow-sm'
                        : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    <span>Beide</span>
                  </button>
                </div>
              </div>

              {/* Dynamic Parameters (VPNid, PWorg, Limits) */}
              <div className="space-y-4 pt-2 border-t border-neutral-100">
                <h3 className="text-sm font-semibold text-neutral-800">Parameters & Kanalen</h3>

                {(service === 'onefixed' || service === 'both') && (
                  <div className="space-y-3 p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-neutral-700">
                        VPNid (OneFixed)
                      </label>
                      <input
                        type="text"
                        value={vpnId}
                        onChange={(e) => setVpnId(e.target.value)}
                        placeholder="bijv. 98900000000000"
                        className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-md focus:ring-2 focus:ring-[#E60000] focus:border-[#E60000] outline-none font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-neutral-700 flex justify-between">
                        <span>Aantal SIP-kanalen</span>
                        <span className="text-neutral-400 font-normal">CAC Limit</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="1000"
                        value={oneFixedLimit}
                        onChange={(e) => setOneFixedLimit(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-md focus:ring-2 focus:ring-[#E60000] focus:border-[#E60000] outline-none font-mono text-xs"
                      />
                    </div>
                  </div>
                )}

                {(service === 'cnoip' || service === 'both') && (
                  <div className="space-y-3 p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-neutral-700">
                        PWorg (CNOIP)
                      </label>
                      <input
                        type="text"
                        value={pwOrg}
                        onChange={(e) => setPwOrg(e.target.value)}
                        placeholder="bijv. 0000"
                        className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-md focus:ring-2 focus:ring-[#E60000] focus:border-[#E60000] outline-none font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-neutral-700 flex justify-between">
                        <span>Aantal SIP-kanalen</span>
                        <span className="text-neutral-400 font-normal">CAC Limit</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="1000"
                        value={cnoipLimit}
                        onChange={(e) => setCnoipLimit(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-md focus:ring-2 focus:ring-[#E60000] focus:border-[#E60000] outline-none font-mono text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Reset */}
              <div className="pt-2 border-t border-neutral-100 flex items-center justify-between">
                <span className="text-xs text-neutral-500">Standaard waarden</span>
                <button
                  type="button"
                  onClick={() => handleServiceChange(service)}
                  className="inline-flex items-center space-x-1 text-xs text-neutral-600 hover:text-[#E60000] transition font-medium"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>

          {/* Script Output Panels (Right) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Main Script Panel */}
            <div className="bg-white rounded-xl shadow-sm border border-neutral-200 flex flex-col overflow-hidden">
              <div className="bg-neutral-900 text-white px-4 py-3 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-red-500" />
                  <span className="text-sm font-mono font-medium">
                    Hoofdscript: {service === 'onefixed' ? 'OneFixed_Script.txt' : service === 'cnoip' ? 'CNOIP_Script.txt' : 'VOF_en_CNOIP_Script.txt'}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleCopyMain}
                    className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      copiedMain 
                        ? 'bg-green-600 text-white' 
                        : 'bg-[#E60000] hover:bg-red-700 text-white shadow-sm'
                    }`}
                  >
                    {copiedMain ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Gekopieerd!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Kopieer</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={handleDownloadMain}
                    className="inline-flex items-center space-x-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded-lg text-xs font-semibold transition border border-neutral-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Opslaan</span>
                  </button>
                </div>
              </div>

              <div className="p-4 bg-neutral-950 text-neutral-100 max-h-[350px] overflow-auto font-mono text-xs sm:text-sm leading-relaxed select-all">
                <pre className="whitespace-pre">{mainScript}</pre>
              </div>

              <div className="bg-neutral-100 px-4 py-2 text-xs text-neutral-500 border-t border-neutral-200 flex justify-between items-center">
                <span>Configuratie Script</span>
                <span className="text-neutral-600 font-medium">{mainScript.split('\n').length} regels</span>
              </div>
            </div>

            {/* SBC Config Panel */}
            <div className="bg-white rounded-xl shadow-sm border border-neutral-200 flex flex-col overflow-hidden">
              <div className="bg-neutral-900 text-white px-4 py-3 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Terminal className="w-4 h-4 text-red-500" />
                  <span className="text-sm font-mono font-medium">
                    SBC Config: {service === 'onefixed' ? 'OneFixed_SBC_Config.txt' : service === 'cnoip' ? 'CNOIP_SBC_Config.txt' : 'VOF_en_CNOIP_SBC_Config.txt'}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleCopySbc}
                    className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      copiedSbc 
                        ? 'bg-green-600 text-white' 
                        : 'bg-[#E60000] hover:bg-red-700 text-white shadow-sm'
                    }`}
                  >
                    {copiedSbc ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Gekopieerd!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Kopieer</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={handleDownloadSbc}
                    className="inline-flex items-center space-x-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded-lg text-xs font-semibold transition border border-neutral-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Opslaan</span>
                  </button>
                </div>
              </div>

              <div className="p-4 bg-neutral-950 text-neutral-100 max-h-[350px] overflow-auto font-mono text-xs sm:text-sm leading-relaxed select-all">
                <pre className="whitespace-pre">{sbcScript}</pre>
              </div>

              <div className="bg-neutral-100 px-4 py-2 text-xs text-neutral-500 border-t border-neutral-200 flex justify-between items-center">
                <span>Session Agent Configuratie</span>
                <span className="text-neutral-600 font-medium">{sbcScript.split('\n').length} regels</span>
              </div>
            </div>

          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-neutral-200 py-4 mt-auto">
        <div className="max-w-7xl mx-auto px-6 text-center text-xs text-neutral-500">
          Vodafone SIP Trunk & SBC Script Generator &bull; Alle rechten voorbehouden
        </div>
      </footer>
    </div>
  );
}
