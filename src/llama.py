import streamlit as st
import ollama
import json

# Must be the first Streamlit command
st.set_page_config(page_title="LLaMA Medical Scribe", layout="wide")

def generate_llama_soap(transcript, context=""):
    """Calls local LLaMA model via Ollama to generate a SOAP note."""
    system_prompt = (
        "You are an expert medical scribe. Summarize the following doctor-patient "
        "transcript into a professional SOAP note. Use clear headings: "
        "SUBJECTIVE, OBJECTIVE, ASSESSMENT, and PLAN. Keep it clinical and concise."
    )
    
    user_input = f"Transcript: {transcript}\n\nAdditional Context: {context}"
    
    try:
        response = ollama.chat(model='llama3.2', messages=[
            {'role': 'system', 'content': system_prompt},
            {'role': 'user', 'content': user_input},
        ])
        return response['message']['content']
    except Exception as e:
        return f"Error connecting to Ollama: {str(e)}"

# --- UI LAYOUT ---
st.title("🩺 LLaMA-Powered Medical Scribe")
st.markdown("---")

# Sidebar for inputs
with st.sidebar:
    st.header("Patient Input")
    audio_file = st.file_uploader("Upload Audio", type=['wav', 'mp3'])
    manual_transcript = st.text_area("Or Paste Transcript:", height=200, 
                                    placeholder="Doctor: How are you feeling?\nPatient: My back hurts...")
    attachments_text = st.text_area("Lab Results/Attachments Context:", 
                                   placeholder="e.g. WBC: 12k, BP: 140/90")
    
    generate_btn = st.button("🚀 Generate SOAP Note", type="primary", use_container_width=True)

# Main Output Area
if generate_btn:
    # Use whatever input is available
    input_text = manual_transcript if manual_transcript else "No transcript provided."
    
    with st.spinner("LLaMA is thinking..."):
        # 1. Call the actual model
        raw_output = generate_llama_soap(input_text, attachments_text)
        
        # 2. Proper Segregated UI for Output
        st.subheader("📋 Clinical Documentation")
        
        # We split the output by headings to create the segregated UI
        # This assumes Llama follows the SUBJECTIVE, OBJECTIVE format
        sections = {"S": "", "O": "", "A": "", "P": ""}
        current_sec = None
        
        for line in raw_output.split('\n'):
            if "SUBJECTIVE" in line.upper(): current_sec = "S"
            elif "OBJECTIVE" in line.upper(): current_sec = "O"
            elif "ASSESSMENT" in line.upper(): current_sec = "A"
            elif "PLAN" in line.upper(): current_sec = "P"
            elif current_sec: sections[current_sec] += line + "\n"

        # Create 4 segregated boxes
        col1, col2 = st.columns(2)
        with col1:
            st.info("### Subjective")
            st.write(sections["S"] if sections["S"] else "No data extracted.")
            st.success("### Objective")
            st.write(sections["O"] if sections["O"] else "No data extracted.")
        with col2:
            st.warning("### Assessment")
            st.write(sections["A"] if sections["A"] else "No data extracted.")
            st.error("### Plan")
            st.write(sections["P"] if sections["P"] else "No data extracted.")

        with st.expander("View Raw LLaMA Output"):
            st.markdown(raw_output)

elif not audio_file and not manual_transcript:
    # This prevents the "Blank Page" look
    st.info("👋 **Welcome! Please upload an audio file or paste a transcript in the sidebar to begin.**")
    st.image("https://img.freepik.com/free-vector/medical-video-call-consultation-illustration_23-2148523318.jpg", width=500)